import type { EchoResponse, HealthResponse } from "@slopchat/shared"
import { useMutation, useQuery } from "@tanstack/react-query"
import { useState } from "react"

const fetchHealth = async (): Promise<HealthResponse> => {
  const res = await fetch("/health")
  if (!res.ok) return Promise.reject(new Error("Health check failed"))
  return res.json()
}

const sendEcho = async (message: string): Promise<EchoResponse> => {
  const res = await fetch("/api/echo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message })
  })
  if (!res.ok) return Promise.reject(new Error("Echo failed"))
  return res.json()
}

export function App() {
  const [message, setMessage] = useState("")

  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: fetchHealth,
    refetchInterval: 5000
  })

  const echoMutation = useMutation({
    mutationFn: sendEcho
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (message.trim()) {
      echoMutation.mutate(message)
    }
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: "2rem" }}>
      <h1>Slopchat POC</h1>

      <section style={{ marginBottom: "2rem" }}>
        <h2>Health Status</h2>
        {healthQuery.isLoading && <p>Checking health...</p>}
        {healthQuery.isError && <p style={{ color: "red" }}>Error: {healthQuery.error.message}</p>}
        {healthQuery.isSuccess && (
          <p style={{ color: "green" }}>
            Status: {healthQuery.data.status} (last check: {new Date(healthQuery.data.timestamp).toLocaleTimeString()})
          </p>
        )}
      </section>

      <section>
        <h2>Echo Test</h2>
        <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Enter message"
            style={{ marginRight: "0.5rem", padding: "0.5rem", width: "300px" }}
          />
          <button
            type="submit"
            disabled={echoMutation.isPending}
            style={{ padding: "0.5rem 1rem" }}
          >
            {echoMutation.isPending ? "Sending..." : "Send Echo"}
          </button>
        </form>

        {echoMutation.isError && <p style={{ color: "red" }}>Error: {echoMutation.error.message}</p>}
        {echoMutation.isSuccess && (
          <p>
            <strong>Response:</strong> {echoMutation.data.echo}
          </p>
        )}
      </section>
    </div>
  )
}
