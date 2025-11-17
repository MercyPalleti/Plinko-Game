export const api = {
  async post(path, body) {
    const res = await fetch(`http://localhost:5000${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    return res.json();
  },
  async get(path) {
    const res = await fetch(`http://localhost:5000${path}`);
    return res.json();
  }
};
