document.documentElement.dataset.theme = new URLSearchParams(location.search).get("theme") || "light";
const choices = ["Restrict access", "Verify outputs", "Limit sensitive data"];
const get = id => document.getElementById(id);
const status = get("status");
const roomId = new URLSearchParams(location.search).get("room");
const relay = room => "https://ntfy.sh/ischool-reveal-" + room;
const idPattern = /^[a-f0-9]{32}$/;
const makeId = () => crypto.randomUUID().replaceAll("-", "");
if (roomId === null) {
  get("host").hidden = false;
  get("start").onclick = startRoom;
} else if (idPattern.test(roomId)) {
  get("voter").hidden = false;
  showBallot(roomId);
} else {
  status.textContent = "This voting link is incomplete. Ask the host for a fresh link.";
}

function startRoom() {
  const room = makeId();
  const ballots = new Map();
  const stream = new EventSource(relay(room) + "/sse");
  const votingUrl = new URL(location.href);
  votingUrl.searchParams.set("room", room);
  get("start").disabled = true;
  status.textContent = "Connecting to the vote relay…";
  let started = false;
  stream.onopen = () => {
    started = true;
    get("start").hidden = true;
    get("room").hidden = false;
    get("share-url").value = votingUrl.href;
    get("count").textContent = ballots.size + " votes received";
    status.textContent = "";
  };
  stream.onerror = () => {
    if (started) {
      status.textContent = "Vote relay disconnected. Reconnecting…";
    } else {
      stream.close();
      get("start").disabled = false;
      status.textContent = "The vote relay is unavailable. Try again.";
    }
  };
  stream.addEventListener("message", event => {
    try {
      const envelope = JSON.parse(event.data);
      const vote = JSON.parse(envelope.message);
      if (envelope.event !== "message" || !idPattern.test(vote.id) || !choices.includes(vote.choice)) return;
      ballots.set(vote.id, vote.choice);
      get("count").textContent = ballots.size + " votes received";
    } catch {
      // Ignore messages that do not match the ballot format.
    }
  });
  get("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(votingUrl.href);
      status.textContent = "Voting link copied.";
    } catch {
      get("share-url").select();
      status.textContent = "Copy the selected voting link.";
    }
  };
  get("reveal").onclick = () => {
    stream.close();
    get("reveal").disabled = true;
    status.textContent = "Poll closed.";
    for (const choice of choices) {
      const total = [...ballots.values()].filter(vote => vote === choice).length;
      const row = document.createElement("div");
      row.className = "result";
      const label = document.createElement("span");
      label.textContent = choice;
      const count = document.createElement("strong");
      count.textContent = total + " · " + (ballots.size ? Math.round(total * 100 / ballots.size) : 0) + "%";
      const bar = document.createElement("progress");
      bar.max = ballots.size || 1;
      bar.value = total;
      bar.setAttribute("aria-label", choice);
      row.append(label, count, bar);
      get("results").append(row);
    }
  };
}

function showBallot(room) {
  const key = "ischool-voter-" + room;
  let id = makeId();
  try {
    id = localStorage.getItem(key) || id;
    localStorage.setItem(key, id);
  } catch {
    // Use this tab's random identifier when storage is unavailable.
  }
  const buttons = choices.map(choice => {
    const button = document.createElement("button");
    button.textContent = choice;
    button.setAttribute("aria-pressed", "false");
    get("vote-buttons").append(button);
    button.onclick = async () => {
      buttons.forEach(option => option.disabled = true);
      status.textContent = "Sending vote…";
      try {
        const response = await fetch(relay(room), {
          method: "POST",
          headers: {"X-Cache": "no"},
          body: JSON.stringify({id, choice})
        });
        if (!response.ok) throw new Error("Vote rejected");
        buttons.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
        status.textContent = "Vote sent. Check the tally with your host.";
      } catch {
        status.textContent = "The relay could not send your vote. Try again.";
      } finally {
        buttons.forEach(option => option.disabled = false);
      }
    };
    return button;
  });
}
