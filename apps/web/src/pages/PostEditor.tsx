import { useEffect, useState } from "react"
import ReactMarkdown from "react-markdown"
import { Link, useNavigate, useParams } from "react-router-dom"
import remarkGfm from "remark-gfm"

import { useCreatePost, usePost, useUpdatePost } from "../hooks/usePosts"

export function PostEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isEditing = !!id

  const postQuery = usePost(id)
  const createMutation = useCreatePost()
  const updateMutation = useUpdatePost()

  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [tagsInput, setTagsInput] = useState("")
  const [showPreview, setShowPreview] = useState(false)

  useEffect(() => {
    if (postQuery.data) {
      setTitle(postQuery.data.title)
      setContent(postQuery.data.content)
      setTagsInput(postQuery.data.tags.join(", "))
    }
  }, [postQuery.data])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const tags = tagsInput
      .split(",")
      .map(t => t.trim())
      .filter(t => t.length > 0)

    if (isEditing) {
      updateMutation.mutateAsync({ data: { content, tags, title }, id })
        .then(() => navigate(`/posts/${id}`))
        .catch((err: Error) => alert(`Failed to save: ${err.message}`))
    } else {
      createMutation.mutateAsync({ content, tags, title })
        .then((newPost) => navigate(`/posts/${newPost.id}`))
        .catch((err: Error) => alert(`Failed to save: ${err.message}`))
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending
  const isLoading = isEditing && postQuery.isLoading

  if (isLoading) {
    return <div style={{ padding: 20 }}>Loading...</div>
  }

  if (isEditing && postQuery.error) {
    return (
      <div style={{ padding: 20 }}>
        <p style={{ color: "red" }}>Error: {(postQuery.error as Error).message}</p>
        <Link to="/">Back to home</Link>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <div style={{ marginBottom: 20 }}>
        <Link to={isEditing ? `/posts/${id}` : "/"} style={{ color: "#0066cc" }}>
          Cancel
        </Link>
      </div>

      <h1>{isEditing ? "Edit Post" : "New Post"}</h1>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: "block", marginBottom: 5, fontWeight: "bold" }}>
            Title
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
            style={{ width: "100%", padding: 8, fontSize: 16 }}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
            <label style={{ fontWeight: "bold" }}>Content (Markdown)</label>
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              style={{
                background: showPreview ? "#0066cc" : "#f0f0f0",
                color: showPreview ? "white" : "black",
                border: "none",
                padding: "4px 12px",
                borderRadius: 4,
                cursor: "pointer"
              }}
            >
              {showPreview ? "Edit" : "Preview"}
            </button>
          </div>
          {showPreview
            ? (
              <div
                style={{
                  border: "1px solid #ddd",
                  padding: 16,
                  minHeight: 300,
                  background: "#fafafa"
                }}
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {content || "*No content*"}
                </ReactMarkdown>
              </div>
            )
            : (
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                required
                rows={15}
                style={{ width: "100%", padding: 8, fontSize: 14, fontFamily: "monospace" }}
              />
            )}
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: "block", marginBottom: 5, fontWeight: "bold" }}>
            Tags (comma-separated)
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={e => setTagsInput(e.target.value)}
            placeholder="e.g., javascript, react, tutorial"
            style={{ width: "100%", padding: 8 }}
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          style={{
            background: "#0066cc",
            color: "white",
            padding: "10px 20px",
            borderRadius: 4,
            border: "none",
            fontSize: 16,
            cursor: isPending ? "not-allowed" : "pointer"
          }}
        >
          {isPending ? "Saving..." : isEditing ? "Update Post" : "Create Post"}
        </button>
      </form>
    </div>
  )
}
