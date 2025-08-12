# FACEIT Streamer Widget for Counter-Strike

This project is a **Faceit statistics widget** designed specifically for streamers who play Counter-Strike. It allows players to easily display their Faceit stats on stream using OBS or any other streaming software with a browser source.

### How it works:

* Streamers enter their Faceit username into the app.
* The app generates a personalized link containing their real-time stats.
* Streamers add this link as a **browser source** in OBS.
* The widget displays their current statistics, including ELO, matches played, K/D ratio, and win rate — all styled beautifully for overlay use.

### Technology & API:

This app is built using React on the frontend and fetches data securely from the Faceit API. The Faceit API key is kept private on the server side, ensuring security and privacy.

The Faceit API used is from [Faceit Developer Portal](https://developers.faceit.com/). The server-side API key is never exposed in client-side code.
