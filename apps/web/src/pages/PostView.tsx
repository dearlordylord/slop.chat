import ReactMarkdown from "react-markdown"
import { Link, useNavigate, useParams } from "react-router-dom"
import remarkGfm from "remark-gfm"

import { useDeletePost, usePost } from "../hooks/usePosts"

export function PostView() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const postQuery = usePost(id)
  const deleteMutation = useDeletePost()

  const handleDelete = () => {
    if (!id) return
    if (!confirm("Are you sure you want to delete this post?")) return
    deleteMutation.mutateAsync(id)
      .then(() => navigate("/"))
      .catch((e: Error) => alert(`Failed to delete: ${e.message}`))
  }

  if (postQuery.isLoading) {
    return <div style={{ padding: 20 }}>Loading...</div>
  }

  if (postQuery.error) {
    return (
      <div style={{ padding: 20 }}>
        <p style={{ color: "red" }}>Error: {(postQuery.error as Error).message}</p>
        <Link to="/">Back to home</Link>
      </div>
    )
  }

  const post = postQuery.data
  if (!post) {
    return (
      <div style={{ padding: 20 }}>
        <p>Post not found</p>
        <Link to="/">Back to home</Link>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <div style={{ marginBottom: 20 }}>
        <Link to="/" style={{ color: "#0066cc" }}>Back to home</Link>
      </div>

      <article>
        <header style={{ marginBottom: 20 }}>
          <h1 style={{ margin: "0 0 10px 0" }}>{post.title}</h1>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            {post.tags.map(tag => (
              <span
                key={tag}
                style={{
                  background: "#f0f0f0",
                  padding: "2px 8px",
                  borderRadius: 4,
                  fontSize: 14
                }}
              >
                {tag}
              </span>
            ))}
          </div>
          <div style={{ color: "#666", fontSize: 14 }}>
            Created: {new Date(post.createdAt).toLocaleString()}
            {post.updatedAt !== post.createdAt && <span>| Updated: {new Date(post.updatedAt).toLocaleString()}</span>}
          </div>
        </header>

        <div style={{ lineHeight: 1.6 }}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {post.content}
          </ReactMarkdown>
        </div>
      </article>

      <div style={{ marginTop: 40, paddingTop: 20, borderTop: "1px solid #ddd", display: "flex", gap: 10 }}>
        <Link
          to={`/posts/${post.id}/edit`}
          style={{
            background: "#0066cc",
            color: "white",
            padding: "8px 16px",
            borderRadius: 4,
            textDecoration: "none"
          }}
        >
          Edit
        </Link>
        <button
          onClick={handleDelete}
          disabled={deleteMutation.isPending}
          style={{
            background: "#cc0000",
            color: "white",
            padding: "8px 16px",
            borderRadius: 4,
            border: "none",
            cursor: deleteMutation.isPending ? "not-allowed" : "pointer"
          }}
        >
          {deleteMutation.isPending ? "Deleting..." : "Delete"}
        </button>
      </div>
    </div>
  )
}
