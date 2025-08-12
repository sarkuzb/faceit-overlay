// src/App.jsx
import React, { useState, useEffect } from "react";

const API_KEY = import.meta.env.VITE_FACEIT_API_KEY;
const API_BASE = "https://open.faceit.com/data/v4";

/* ---------------- helpers ---------------- */
function findKDFromLifetime(lifetime = {}) {
  const keys = Object.keys(lifetime || {});
  const kdKey = keys.find(
    (k) =>
      k.toLowerCase().includes("k/d") ||
      k.toLowerCase().includes("kdr") ||
      k.toLowerCase().includes("kd ratio") ||
      k.toLowerCase().includes("kill/death")
  );
  if (kdKey) {
    const val = lifetime[kdKey];
    return typeof val === "object" && val.value ? val.value : val;
  }
  if (lifetime["Average K/D Ratio"]?.value)
    return lifetime["Average K/D Ratio"].value;
  if (lifetime["Average K/D"]?.value) return lifetime["Average K/D"].value;
  return null;
}

// Corrected: returns level + tailwind classes based on the exact ELO ranges you gave
function getLevelData(elo) {
  if (elo == null) return { level: null, className: "bg-gray-600 text-white" };

  // Level 10: 2001+
  if (elo >= 2001)
    return {
      level: 10,
      className: "border-5 rounded-full text-red-600 font-extrabold",
    };

  // Level 9: 1751 - 2000
  if (elo >= 1751)
    return {
      level: 9,
      className: "border-5 rounded-full text-orange-500 font-extrabold",
    };

  // Level 8: 1531 - 1750
  if (elo >= 1531)
    return {
      level: 8,
      className: "border-5 rounded-full text-orange-500 font-extrabold",
    };

  // Level 7: 1351 - 1530
  if (elo >= 1351)
    return {
      level: 7,
      className: "border-5 rounded-full text-yellow-500 font-extrabold",
    };

  // Level 6: 1201 - 1350
  if (elo >= 1201)
    return {
      level: 6,
      className: "border-5 rounded-full text-yellow-500 font-extrabold",
    };

  // Level 5: 1051 - 1200
  if (elo >= 1051)
    return {
      level: 5,
      className: "border-5 rounded-full text-yellow-500 font-extrabold",
    };

  // Level 4: 901 - 1050
  if (elo >= 901)
    return {
      level: 4,
      className: "border-5 rounded-full text-yellow-500 font-extrabold",
    };

  // Level 3: 751 - 900
  if (elo >= 751)
    return {
      level: 3,
      className: "border-5 rounded-full text-green-500 font-extrabold",
    };

  // Level 2: 501 - 750
  if (elo >= 501)
    return {
      level: 2,
      className: "border-5 rounded-full text-green-500 font-extrabold",
    };

  // Level 1: 100 - 500
  if (elo >= 100)
    return {
      level: 1,
      className: "border-5 rounded-full text-white font-extrabold",
    };

  // below 100: no level
  return { level: null, className: "bg-gray-600 text-white" };
}

async function fetchStatsWithFallback(player_id) {
  try {
    let sRes = await fetch(`${API_BASE}/players/${player_id}/stats/cs2`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
    });
    if (sRes.status === 404) {
      sRes = await fetch(`${API_BASE}/players/${player_id}/stats/csgo`, {
        headers: { Authorization: `Bearer ${API_KEY}` },
      });
    }
    if (sRes.ok) return await sRes.json();
  } catch (e) {
    console.warn("fetchStatsWithFallback error:", e);
  }
  return null;
}

async function fetchStatsFromHistory(player_id) {
  try {
    const res = await fetch(
      `${API_BASE}/players/${player_id}/history?game=cs2&limit=100&offset=0`,
      {
        headers: { Authorization: `Bearer ${API_KEY}` },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const matches = data.items || [];
    if (!matches.length) return null;

    let wins = 0,
      kills = 0,
      deaths = 0;
    for (const match of matches) {
      const ps = match.stats || {};
      kills += Number(ps.Kills || ps.kills || 0);
      deaths += Number(ps.Deaths || ps.deaths || 0);
      if (
        match.results?.winner &&
        match.team_id &&
        match.results.winner === match.team_id
      ) {
        wins++;
      }
    }
    const winRate = ((wins / matches.length) * 100).toFixed(1);
    const kd = deaths > 0 ? (kills / deaths).toFixed(2) : kills.toFixed(2);
    return {
      lifetime: {
        Matches: matches.length,
        "Win Rate %": winRate,
        "K/D Ratio": kd,
      },
    };
  } catch (e) {
    console.warn("fetchStatsFromHistory error:", e);
    return null;
  }
}

/* ---------------- component ---------------- */
export default function App() {
  const [nick, setNick] = useState("");
  const [player, setPlayer] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showName, setShowName] = useState(true);
  const [showAvatar, setShowAvatar] = useState(true);
  const [showElo, setShowElo] = useState(true);
  const [showMatches, setShowMatches] = useState(true);
  const [showKD, setShowKD] = useState(true);
  const [showWinRate, setShowWinRate] = useState(true);

  const [embedMode, setEmbedMode] = useState(false);

  async function handleSearch(e, overrideNick = null) {
    e?.preventDefault?.();
    const searchNick = ((overrideNick ?? nick) || "").trim();
    if (!searchNick) {
      setError("Type a FACEIT nickname.");
      return;
    }

    setError("");
    setLoading(true);
    setPlayer(null);
    setStats(null);

    try {
      const pRes = await fetch(
        `${API_BASE}/players?nickname=${encodeURIComponent(searchNick)}`,
        {
          headers: { Authorization: `Bearer ${API_KEY}` },
        }
      );
      if (!pRes.ok) {
        const txt = await pRes.text();
        throw new Error(`Player request failed: ${pRes.status} ${txt}`);
      }
      const pData = await pRes.json();
      const player_id = pData.player_id;
      const avatar = pData.avatar || null;
      const nickname = pData.nickname || null;
      const elo =
        (pData.games && Object.values(pData.games)[0]?.faceit_elo) ||
        pData.faceit_elo ||
        null;

      const { level, className } = getLevelData(elo);

      setPlayer({
        player_id,
        avatar,
        nickname,
        elo,
        level,
        levelClass: className,
      });

      if (!player_id) {
        setError("Could not find player_id in response.");
        setLoading(false);
        return;
      }

      let sData = await fetchStatsWithFallback(player_id);
      if (!sData) {
        sData = await fetchStatsFromHistory(player_id);
      }
      setStats(sData || { lifetime: {} });
    } catch (err) {
      console.error(err);
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const autoNick = urlParams.get("nick");
    if (autoNick) {
      setNick(autoNick);
      setShowName(urlParams.get("showName") !== "false");
      setShowAvatar(urlParams.get("showAvatar") !== "false");
      setShowElo(urlParams.get("showElo") !== "false");
      setShowMatches(urlParams.get("showMatches") !== "false");
      setShowKD(urlParams.get("showKD") !== "false");
      setShowWinRate(urlParams.get("showWinRate") !== "false");
      setEmbedMode(urlParams.get("embed") === "1");
      handleSearch(null, autoNick);
    }
  }, []);

  const lifetime = stats?.lifetime || {};
  const matches =
    lifetime["Matches"]?.value ||
    lifetime["matches"]?.value ||
    lifetime["Matches"] ||
    null;
  const kd = findKDFromLifetime(lifetime);
  const winRate =
    lifetime["Win Rate %"]?.value || lifetime["Win Rate %"] || null;

  const obsLink = player?.nickname
    ? `${window.location.origin}/?nick=${encodeURIComponent(
        player.nickname
      )}&embed=1&showName=${showName}&showAvatar=${showAvatar}&showElo=${showElo}&showMatches=${showMatches}&showKD=${showKD}&showWinRate=${showWinRate}`
    : "";

  return (
    <div
      className={`min-h-screen flex items-center justify-center ${
        embedMode
          ? "bg-transparent"
          : "bg-gradient-to-b from-gray-900 via-gray-900 to-gray-800"
      } text-white p-6`}
    >
      <div
        className={`w-full max-w-xl ${
          embedMode
            ? "bg-[rgba(10,10,12,0.85)] border border-gray-800 shadow-lg backdrop-blur-sm"
            : "bg-[rgba(10,10,12,0.7)] border border-gray-800 shadow-lg backdrop-blur-sm"
        } rounded-xl p-6`}
      >
        {!embedMode && (
          <h1 className="text-2xl font-semibold text-center mb-4">
            FACEIT Overlay (OBS)
          </h1>
        )}

        {!embedMode && (
          <form onSubmit={handleSearch} className="flex gap-2 mb-4">
            <input
              className="flex-1 bg-gray-900 placeholder-gray-400 border border-gray-700 rounded px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Enter FACEIT nickname (case sensitive)"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
            />
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded text-sm font-medium"
              disabled={loading}
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </form>
        )}

        {error && <div className="mb-3 text-red-400 text-sm">{error}</div>}

        <div className="flex items-start gap-4">
          {showAvatar && player?.avatar && (
            <div className="flex-none w-28">
              <div className="w-28 h-28 rounded-lg bg-gray-800 flex items-center justify-center overflow-hidden border border-gray-700">
                <img
                  src={player.avatar}
                  alt="avatar"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}

          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <div>
                {showName && (
                  <div className="text-lg font-semibold">
                    {player?.nickname || "—"}
                  </div>
                )}
              </div>
              {showElo && (
                <div className="text-right flex gap-4">
                  <div>
                    <div className="text-gray-100 text-xs">ELO</div>
                    <div className="text-2xl font-bold">
                      {player?.elo ?? "—"}
                    </div>
                  </div>
                  <div className="p-2 bg-zinc-900 rounded-full flex items-center justify-center">
                    {player?.level && (
                      <div
                        className={`w-10 h-10 mx-auto flex items-center justify-center rounded-full font-bold text-sm ${player.levelClass}`}
                        title={`Level ${player.level} (${player.elo} ELO)`}
                      >
                        {player.level}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div
              className="mt-3 grid gap-3"
              style={{
                gridTemplateColumns: `repeat(${
                  [showMatches, showKD, showWinRate].filter(Boolean).length || 1
                }, minmax(0, 1fr))`,
              }}
            >
              {showMatches && (
                <div className="bg-[rgba(255,255,255,0.03)] rounded p-2 text-center">
                  <div className="text-xs text-gray-100">Matches</div>
                  <div className="text-lg font-medium">{matches ?? "—"}</div>
                </div>
              )}
              {showKD && (
                <div className="bg-[rgba(255,255,255,0.03)] rounded p-2 text-center">
                  <div className="text-xs text-gray-100">K/D</div>
                  <div className="text-lg font-medium">{kd ?? "—"}</div>
                </div>
              )}
              {showWinRate && (
                <div className="bg-[rgba(255,255,255,0.03)] rounded p-2 text-center">
                  <div className="text-xs text-gray-100">Win Rate %</div>
                  <div className="text-lg font-medium">{winRate ?? "—"}</div>
                </div>
              )}
            </div>

            {!embedMode && obsLink && (
              <div className="mt-4 bg-gray-800 border border-gray-700 rounded p-3">
                <div className="text-xs text-gray-400 mb-1">
                  OBS Browser Source Link
                </div>
                <div className="flex items-center">
                  <input
                    type="text"
                    readOnly
                    className="flex-1 bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-gray-200"
                    value={obsLink}
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(obsLink)}
                    className="ml-2 px-2 py-1 text-xs bg-indigo-600 hover:bg-indigo-500 rounded"
                  >
                    Copy
                  </button>
                </div>
              </div>
            )}

            {!embedMode && (
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                <label>
                  <input
                    type="checkbox"
                    checked={showName}
                    onChange={() => setShowName((v) => !v)}
                  />{" "}
                  Show Name
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={showAvatar}
                    onChange={() => setShowAvatar((v) => !v)}
                  />{" "}
                  Show Avatar
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={showElo}
                    onChange={() => setShowElo((v) => !v)}
                  />{" "}
                  Show ELO
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={showMatches}
                    onChange={() => setShowMatches((v) => !v)}
                  />{" "}
                  Show Matches
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={showKD}
                    onChange={() => setShowKD((v) => !v)}
                  />{" "}
                  Show K/D
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={showWinRate}
                    onChange={() => setShowWinRate((v) => !v)}
                  />{" "}
                  Show Win Rate
                </label>
              </div>
            )}
          </div>
        </div>

        {!embedMode && (
          <div className="mt-4 text-xs text-gray-500">
            <details>
              <summary>Debug / API response</summary>
              <pre>{JSON.stringify({ player, stats }, null, 2)}</pre>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}
