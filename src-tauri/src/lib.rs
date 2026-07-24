#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();

    // Remembers the widget's position (and size) between launches, so it comes
    // back where the user parked it. Desktop-only: the plugin has no mobile
    // implementation, hence the cfg gate matching the Cargo.toml target.
    #[cfg(any(target_os = "macos", windows, target_os = "linux"))]
    let builder = builder.plugin(tauri_plugin_window_state::Builder::default().build());

    builder
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
