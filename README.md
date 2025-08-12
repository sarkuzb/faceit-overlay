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
<img width="573" height="430" alt="{97247979-29DD-4576-8497-15C4A46B38EE}" src="https://github.com/user-attachments/assets/0936c417-bda7-42e7-a3a8-b6250099ca1d" />
<img width="1200" height="832" alt="{9565A518-B72A-414D-8BC9-FDCE690599D2}" src="https://github.com/user-attachments/assets/94fb5d38-9018-4b02-bdfe-2131d5dc4fc7" />
