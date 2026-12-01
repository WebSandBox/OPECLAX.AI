const baseUrl = (process.env.OPECLAX_API_URL ?? "").replace(/\\/+$/, "");
const apiKey = process.env.OPECLAX_API_KEY;
const message = process.argv.slice(2).join(" ").trim();

if (!baseUrl || !apiKey || !message) {
  console.error("Set OPECLAX_API_URL and OPECLAX_API_KEY, then pass a message.");
  process.exit(1);
}

const response = await fetch(baseUrl + "/api/v1/echo", {
  method: "POST",
  headers: {
    authorization: "Bearer " + apiKey,
    "content-type": "application/json",
    accept: "application/json"
  },
  body: JSON.stringify({ message })
});
const result = await response.json().catch(() => ({}));
if (!response.ok) {
  console.error("OPECLAX request failed:", response.status, result.error?.code ?? "UNKNOWN");
  process.exit(1);
}
console.log(result.data.echo);
