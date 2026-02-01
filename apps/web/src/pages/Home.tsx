import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"

import { usePosts, useSearchPosts, useTags } from "../hooks/usePosts"

export function Home() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tag = searchParams.get("tag") ?? undefined
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearching, setIsSearching] = useState(false)

  const postsQuery = usePosts(1, 20, tag)
  const searchResults = useSearchPosts(isSearching ? searchQuery : "", 1, 20)
  const tagsQuery = useTags()

  const displayData = isSearching && searchQuery ? searchResults : postsQuery

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      setIsSearching(true)
    }
  }

  const clearSearch = () => {
    setSearchQuery("")
    setIsSearching(false)
  }

  const selectTag = (t: string) => {
    clearSearch()
    setSearchParams({ tag: t })
  }

  const clearTag = () => {
    setSearchParams({})
  }

  return (
    <div style={{ display: "flex", maxWidth: 1200, margin: "0 auto", padding: 20, gap: 40 }}>
      <aside style={{ width: 200, flexShrink: 0 }}>
        <h3>Tags</h3>
        {tag && (
          <div style={{ marginBottom: 10 }}>
            <span style={{ background: "#e0e0e0", padding: "2px 8px", borderRadius: 4 }}>
              {tag}
            </span>
            <button onClick={clearTag} style={{ marginLeft: 8, cursor: "pointer" }}>x</button>
          </div>
        )}
        {tagsQuery.data?.tags.map(t => (
          <div key={t}>
            <button
              onClick={() => selectTag(t)}
              style={{
                background: "none",
                border: "none",
                color: "#0066cc",
                cursor: "pointer",
                padding: "4px 0",
                textDecoration: tag === t ? "underline" : "none"
              }}
            >
              {t}
            </button>
          </div>
        ))}
      </aside>

      <main style={{ flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h1>Slopchat</h1>
          <Link
            to="/posts/new"
            style={{
              background: "#0066cc",
              color: "white",
              padding: "8px 16px",
              borderRadius: 4,
              textDecoration: "none"
            }}
          >
            New Post
          </Link>
        </div>

        <form onSubmit={handleSearch} style={{ marginBottom: 20, display: "flex", gap: 10 }}>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search posts..."
            style={{ flex: 1, padding: 8 }}
          />
          <button type="submit" style={{ padding: "8px 16px" }}>Search</button>
          {isSearching && <button type="button" onClick={clearSearch} style={{ padding: "8px 16px" }}>Clear</button>}
        </form>

        {displayData.isLoading && <p>Loading...</p>}
        {displayData.error && <p style={{ color: "red" }}>Error: {(displayData.error as Error).message}</p>}

        {displayData.data?.posts.length === 0 && <p>No posts found.</p>}

        {displayData.data?.posts.map(post => (
          <article
            key={post.id}
            style={{
              border: "1px solid #ddd",
              padding: 16,
              marginBottom: 16,
              borderRadius: 4
            }}
          >
            <Link
              to={`/posts/${post.id}`}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <h2 style={{ margin: "0 0 8px 0" }}>{post.title}</h2>
            </Link>
            <p style={{ color: "#666", margin: "0 0 8px 0" }}>
              {post.content.slice(0, 200)}
              {post.content.length > 200 && "..."}
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {post.tags.map(t => (
                <span
                  key={t}
                  style={{
                    background: "#f0f0f0",
                    padding: "2px 8px",
                    borderRadius: 4,
                    fontSize: 14
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 8, color: "#999", fontSize: 14 }}>
              {new Date(post.createdAt).toLocaleDateString()}
            </div>
          </article>
        ))}

        {displayData.data && displayData.data.totalPages > 1 && (
          <div style={{ textAlign: "center", marginTop: 20 }}>
            Page {displayData.data.page} of {displayData.data.totalPages}
          </div>
        )}
      </main>
    </div>
  )
}
