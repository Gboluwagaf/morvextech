/* The one setting for the site.
     launch  : the live site. Signup sends one request to Morvex Tech. The website ships with this.
     preview : everything faked, nothing sent. Works only on localhost or 127.0.0.1; anywhere else it behaves as launch.
     full    : for later, when the signup service is connected. Not built yet, so it behaves as launch.
   node tests/mode.js fails if this is not "launch". */
window.MORVEX_CONFIG = { mode: "launch" };
