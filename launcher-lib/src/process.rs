use log::error;
//use modrinth_sandbox::SandboxEnv;
use std::{collections::HashMap, path::Path, time::Duration};
use tokio::{
    process::{Child, Command},
    task::{self},
};
use uuid::Uuid;

use crate::{
    error::{Error, Result},
    launcher::logs,
};

#[derive(Default)]
pub struct Processes {
    pub state: HashMap<String, Process>,
    // profile id to process id
    ptu: HashMap<String, String>,
}

impl Processes {
    pub fn insert(&mut self, process: Process) {
        self.ptu
            .insert(process.profile_id.clone(), process.uuid.clone());
        self.state.insert(process.uuid.clone(), process);
    }
    pub fn remove(&mut self, uuid: &str) {
        if let Some(data) = self.state.remove(uuid) {
            self.ptu.remove(&data.profile_id);

            if let Some(watcher) = data.startup_watcher {
                watcher.cancel();
            }
        }
    }

    pub fn get_running(&self) -> Vec<String> {
        self.ptu.keys().cloned().collect::<Vec<String>>()
    }

    pub fn remove_list(&mut self, uuids: &[String]) {
        for uuid in uuids {
            self.remove(uuid);
        }
    }

    pub fn has(&self, uuid: &str) -> bool {
        self.state.contains_key(uuid)
    }

    pub fn get(&self, uuid: &str) -> Option<&Process> {
        self.state.get(uuid)
    }
    pub fn get_mut(&mut self, profile_id: &str) -> Option<&mut Process> {
        if let Some(uuid) = self.ptu.get(profile_id) {
            self.state.get_mut(uuid)
        } else {
            None
        }
    }
}

fn get_modified_time(file: &Path, now: &std::time::SystemTime) -> std::io::Result<bool> {
    let metadata = file.metadata()?;
    let modified = metadata.modified()?;

    Ok(&modified > now)
}

#[derive(Debug)]
pub struct Process {
    pub pid: i64,
    pub uuid: String,
    pub name: String,
    pub exe: String,
    pub profile_id: String,
    pub child: InstanceType,
    pub startup_watcher: Option<tokio_util::sync::CancellationToken>,
}

impl Process {
    /*pub async fn spawn_sandboxed(
        profile_id: String,
        cmd: modrinth_sandbox::SandboxCommand,
        on_ready: tokio::sync::oneshot::Sender<String>,
    ) -> Result<Self> {
        let mut sbox = modrinth_sandbox::SandboxEnv::new().await?;
        let process = sbox.spawn(cmd).await?;

        let inst = InstanceType::Sandbox(process);
        process.run_on_finish(Box::new(move || {
            if let Err(err) = on_ready.send("ok".to_string()) {
                log::error!("Failed to send on ready. {}", err);
            }
        }));

        process.try_wait()?;

        process.Ok(Self {
            pid: process.id().unwrap_or_default().as_u32() as i64,
            uuid: Uuid::new_v4().to_string(),
            name: "mc-sandbox".to_string(),
            exe: "".to_string(),
            profile_id,
            child,
            startup_watcher: None,
        })
    }*/

    pub async fn spawn(
        exe: String,
        args: Vec<String>,
        profile_id: String,
        game_directory: &Path,
        on_ready: tokio::sync::oneshot::Sender<String>,
        max_wait_to_start: Option<u64>,
    ) -> Result<Self> {
        let uuid = Uuid::new_v4().to_string();

        let now = std::time::SystemTime::now();

        let ps = Command::new(&exe)
            .current_dir(game_directory)
            // nothing reads these; a full pipe would block the game. readiness comes from latest.log
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .args(args)
            .spawn()?;

        // =======================
        // START: get-process-info
        // =======================

        let pid = sysinfo::Pid::from_u32(ps.id().unwrap_or_default());
        let mut system = sysinfo::System::new().map_err(|err| Error::Generic(err.to_string()))?;

        system.refresh_processes(sysinfo::ProcessesToUpdate::All, true);

        let process = system
            .process(pid)
            .ok_or_else(|| Error::NotFound("Failed to find process".to_string()))?;
        let name = process.name().to_string_lossy().to_string();
        let Some(path) = process.exe() else {
            return Err(Error::NotFound(format!(
                "Process {} has no accessable path.",
                pid.as_u32(),
            )));
        };
        let exe_path = path.to_string_lossy().to_string();

        let child = InstanceType::Full(ps);

        // =====================
        // END: get-process-info
        // =====================

        let cancellation_token = tokio_util::sync::CancellationToken::new();

        let log_file = game_directory.join("logs/latest.log");
        let token = cancellation_token.clone();
        task::spawn(async move {
            let mut interval = tokio::time::interval(Duration::from_millis(250));
            let watched = pid;
            // default is about 5 min (1200 ticks of 250ms)
            let max_ticks = max_wait_to_start.unwrap_or(1200) + 8;
            let mut log_file_ready = false;
            let mut tick_count = 0;
            let mut cursor = 0;
            // unfinished last line of the previous read
            let mut partial = String::new();

            'watcher: loop {
                interval.tick().await;

                if token.is_cancelled() {
                    if let Err(err) = on_ready.send("process::exited".to_string()) {
                        log::error!("Failed to send on ready. {}", err);
                    }
                    break;
                }

                tick_count += 1;

                if !log_file_ready {
                    if log_file.exists() {
                        match get_modified_time(&log_file, &now) {
                            Ok(ready) => {
                                log_file_ready = ready;
                            }
                            Err(err) => {
                                error!("{}", err);
                                if let Err(err) = on_ready.send("error::io".to_string()) {
                                    log::error!("Failed to send on ready. {}", err);
                                }
                                break 'watcher;
                            }
                        }
                    }
                } else {
                    match logs::get_latest_log_cursor(&log_file, cursor).await {
                        Ok(result) => {
                            cursor = result.cursor;
                            partial.push_str(&result.line);
                            let complete = match partial.rfind('\n') {
                                Some(end) => partial.drain(..=end).collect::<String>(),
                                None => String::new(),
                            };
                            for x in complete.split('\n') {
                                // match the message only: newer versions (26.3+) changed the thread/logger prefix
                                if x.contains("Sound engine started") {
                                    log::debug!("Game is ready!");
                                    if let Err(err) = on_ready.send("ok".to_string()) {
                                        log::error!("Failed to send on ready. {}", err);
                                    }
                                    break 'watcher;
                                }
                            }
                        }
                        Err(err) => {
                            log::error!("Launch watcher errored! {}", err);
                            if let Err(err) = on_ready.send("error::io".to_string()) {
                                log::error!("Failed to send on ready. {}", err);
                            }
                            break 'watcher;
                        }
                    }
                }

                if tick_count >= max_ticks {
                    if let Ok(mut system) = sysinfo::System::new() {
                        system.refresh_processes(sysinfo::ProcessesToUpdate::All, true);

                        if let Some(process) = system.process(watched) {
                            process.kill();
                        }
                    }

                    log::debug!("Game failed to launch killing.");

                    if let Err(err) = on_ready.send("error::timeout".to_string()) {
                        log::error!("Failed to send on ready. {}", err);
                    }

                    break 'watcher;
                }
            }
        });

        Ok(Self {
            pid: pid.as_u32() as i64,
            uuid,
            name,
            exe: exe_path,
            profile_id,
            child,
            startup_watcher: Some(cancellation_token),
        })
    }
    pub async fn status(&mut self) -> Result<Option<i32>> {
        match &mut self.child {
            InstanceType::Unknown => Ok(None),
            /*InstanceType::Sandbox(child) => {
                Ok(child.try_wait()?.map(|x| x.code().unwrap_or_default()))
            }*/
            InstanceType::Full(child) => {
                Ok(child.try_wait()?.map(|x| x.code().unwrap_or_default()))
            }
            InstanceType::Partial(pid) => {
                let mut system =
                    sysinfo::System::new().map_err(|err| Error::Generic(err.to_string()))?;
                let id = sysinfo::Pid::from_u32(*pid);
                if system.refresh_processes(sysinfo::ProcessesToUpdate::Some(&[id]), true) == 0 {
                    return Ok(Some(0));
                }

                if let Some(process) = system.process(id) {
                    if process.status() == sysinfo::ProcessStatus::Run {
                        Ok(None)
                    } else {
                        Ok(Some(0))
                    }
                } else {
                    Ok(Some(0))
                }
            }
        }
    }
    pub async fn kill(&mut self) -> Result<()> {
        if let Some(watcher) = &self.startup_watcher {
            watcher.cancel();
        }

        match &mut self.child {
            InstanceType::Unknown => Err(Error::Generic("No active instance".to_string())),
            // InstanceType::Sandbox(child) => Ok(child.kill().await?),
            InstanceType::Full(child) => Ok(child.kill().await?),
            InstanceType::Partial(pid) => {
                let mut system =
                    sysinfo::System::new().map_err(|err| Error::Generic(err.to_string()))?;
                let id = sysinfo::Pid::from_u32(*pid);
                if system.refresh_processes(sysinfo::ProcessesToUpdate::Some(&[id]), true) == 1
                    && let Some(process) = system.process(id)
                {
                    process.kill();
                }
                Ok(())
            }
        }
    }
    pub fn pid(&self) -> Option<u32> {
        match &self.child {
            InstanceType::Unknown => None,
            //InstanceType::Sandbox(child) => child.id(),
            InstanceType::Full(child) => child.id(),
            InstanceType::Partial(pid) => Some(*pid),
        }
    }
}

#[derive(Default)]
pub enum InstanceType {
    #[default]
    Unknown,
    Full(Child),
    Partial(u32),
    // Sandbox(modrinth_sandbox::SandboxChild),
}

impl std::fmt::Debug for InstanceType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            InstanceType::Unknown => write!(f, "Instance(Unknown)"),
            InstanceType::Full(child) => {
                write!(f, "Instance(Full:{})", child.id().unwrap_or_default())
            }
            InstanceType::Partial(p) => write!(f, "Instance(Partial:{})", p),
        }
    }
}
