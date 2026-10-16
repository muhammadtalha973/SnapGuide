export default {
  async scheduled(_event, env) {
    const url = env.API_HEALTH_URL
    const response = await fetch(url, { method: 'GET', redirect: 'follow' })
    if (!response.ok) {
      throw new Error(`Keepalive failed: ${response.status} ${url}`)
    }
  },
}
