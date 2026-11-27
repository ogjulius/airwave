// Airwave app profile — Firefox prefs that make this instance behave like an
// app window instead of a browser. Only affects this profile.

// Open straight into Airwave, no first-run tour, no "set as default" nagging.
user_pref("browser.startup.homepage", "http://127.0.0.1:7577/");
user_pref("browser.startup.page", 1);
user_pref("browser.startup.firstrunSkipsHomepage", false);
user_pref("browser.aboutwelcome.enabled", false);
user_pref("browser.shell.checkDefaultBrowser", false);
user_pref("browser.messaging-system.whatsNewPanel.enabled", false);
user_pref("browser.startup.homepage_override.mstone", "ignore");
user_pref("datareporting.policy.dataSubmissionPolicyBypassNotification", true);
user_pref("trailhead.firstrun.didSeeAboutWelcome", true);

// Chrome-less window: tab strip and toolbar are hidden by userChrome.css.
user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);
user_pref("browser.tabs.inTitlebar", 0);
user_pref("browser.toolbars.bookmarks.visibility", "never");
user_pref("browser.tabs.warnOnClose", false);
user_pref("browser.sessionstore.resume_from_crash", false);
user_pref("browser.warnOnQuitShortcut", false);
user_pref("full-screen-api.warning.timeout", 0);

// Exports should land in Downloads without a dialog.
user_pref("browser.download.useDownloadDir", true);
user_pref("browser.download.folderList", 1);

// Media keys and background audio: this is a music player.
user_pref("media.hardwaremediakeys.enabled", true);
user_pref("dom.audiocontext.testing", false);
user_pref("media.autoplay.default", 0);
user_pref("media.autoplay.blocking_policy", 0);

// Quieter: no pocket, no sponsored tiles, no password manager prompts.
user_pref("extensions.pocket.enabled", false);
user_pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
user_pref("signon.rememberSignons", false);
user_pref("browser.contentblocking.category", "standard");
