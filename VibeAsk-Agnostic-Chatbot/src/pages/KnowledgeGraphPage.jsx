import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthStore, usePersonalizationStore } from '../store/useStore'
import {
  RiAddLine,
  RiCheckLine,
  RiClipboardLine,
  RiCompass3Line,
  RiDeleteBin6Line,
  RiEyeLine,
  RiFlashlightLine,
  RiFocus3Line,
  RiFullscreenExitLine,
  RiMindMap,
  RiRouteLine,
  RiSearchLine,
  RiSparklingLine,
  RiSubtractLine,
} from 'react-icons/ri'

const domainPalette = {
  Mathematics: '#f59e0b',
  'Computer Science': '#22d3ee',
  Physics: '#818cf8',
  Biology: '#ec4899',
  Statistics: '#a78bfa',
  Chemistry: '#10b981',
  General: '#38bdf8',
}

const levels = { foundational: 0, intermediate: 1, advanced: 2 }
const masteryStorageKey = 'edugraph.knowledge.mastered'
const generatedGraphStorageKey = 'edugraph.knowledge.generated'

const domainToExamSubject = (domain = '') => {
  const lower = domain.toLowerCase()
  if (lower.includes('phys')) return 'physics'
  if (lower.includes('chem')) return 'chemistry'
  if (lower.includes('bio')) return 'biology'
  if (lower.includes('comp') || lower.includes('ai') || lower.includes('data')) return 'computerScience'
  return 'math'
}

const getDomainColor = (domain = '') => {
  if (domainPalette[domain]) return domainPalette[domain]
  const lower = domain.toLowerCase()
  if (lower.includes('math') || lower.includes('calc') || lower.includes('alg')) return '#f59e0b'
  if (lower.includes('comp') || lower.includes('ai') || lower.includes('program')) return '#22d3ee'
  if (lower.includes('phys') || lower.includes('quant') || lower.includes('mech')) return '#818cf8'
  if (lower.includes('bio') || lower.includes('genet')) return '#ec4899'
  if (lower.includes('chem')) return '#10b981'
  if (lower.includes('stat') || lower.includes('prob')) return '#a78bfa'
  return '#38bdf8'
}

function readLocalMastered() {
  try {
    const saved = JSON.parse(localStorage.getItem(masteryStorageKey) || '[]')
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

function readLocalGeneratedGraph() {
  try {
    const saved = JSON.parse(localStorage.getItem(generatedGraphStorageKey) || '{"nodes":[],"edges":[]}')
    if (!Array.isArray(saved.nodes)) return { nodes: [], edges: [] }
    const nodes = saved.nodes.filter(
      (node) =>
        node &&
        typeof node.id === 'string' &&
        typeof node.label === 'string' &&
        typeof node.domain === 'string' &&
        levels[node.level] !== undefined &&
        Array.isArray(node.prerequisites)
    )
    const nodeIds = new Set(nodes.map((node) => node.id))
    const edges = (Array.isArray(saved.edges) ? saved.edges : []).filter(
      (edge) => edge && nodeIds.has(edge.source) && nodeIds.has(edge.target)
    )
    return { nodes, edges }
  } catch {
    return { nodes: [], edges: [] }
  }
}

function mergeGraphs(current, incoming) {
  const nodesById = new Map(current.nodes.map((node) => [node.id, node]))
  ;(incoming.nodes || []).forEach((node) => {
    const existing = nodesById.get(node.id)
    nodesById.set(node.id, {
      ...node,
      ...existing,
      label: existing?.label || node.label,
      domain: existing?.domain || node.domain,
      level: existing?.level || node.level,
      description: node.description || existing?.description || '',
      prerequisites: [...new Set([...(existing?.prerequisites || []), ...(node.prerequisites || [])])],
    })
  })

  const nodes = [...nodesById.values()]
  const nodeIds = new Set(nodes.map((node) => node.id))
  const edgeMap = new Map()
  ;[
    ...(current.edges || []),
    ...(incoming.edges || []),
    ...nodes.flatMap((node) =>
      (node.prerequisites || []).map((source) => ({ source, target: node.id, type: 'prerequisite' }))
    ),
  ].forEach((edge) => {
    if (nodeIds.has(edge.source) && nodeIds.has(edge.target)) {
      edgeMap.set(`${edge.source}->${edge.target}`, edge)
    }
  })

  return { nodes, edges: [...edgeMap.values()] }
}

function saveLocalGeneratedGraph(graph) {
  try {
    const generatedNodes = graph.nodes.filter((node) => node.id.startsWith('generated-')).slice(-80)
    const nodeIds = new Set(graph.nodes.map((node) => node.id))
    const edges = graph.edges.filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target))
    localStorage.setItem(generatedGraphStorageKey, JSON.stringify({ nodes: generatedNodes, edges }))
  } catch {
    // ignore storage quota errors
  }
}

function buildLocalGraphPath(graph, goal, mastered) {
  const normalizedGoal = goal.trim().replace(/\s+/g, ' ').toLowerCase()
  const goalNode = graph.nodes.find(
    (node) => node.id === goal || node.label.trim().replace(/\s+/g, ' ').toLowerCase() === normalizedGoal
  )
  if (!goalNode?.id.startsWith('generated-')) return null

  const nodesById = new Map(graph.nodes.map((node) => [node.id, node]))
  const visited = new Set()
  const ordered = []
  function visit(id) {
    if (visited.has(id)) return
    const node = nodesById.get(id)
    if (!node) return
    visited.add(id)
    for (const prerequisite of node.prerequisites || []) visit(prerequisite)
    ordered.push(node)
  }
  visit(goalNode.id)

  const roadmapNodeIds = ordered.map((node) => node.id)
  const roadmapIds = new Set(roadmapNodeIds)
  const masteredIds = new Set(mastered)
  return {
    found: true,
    goal: goalNode.label,
    generated: true,
    roadmapNodeIds,
    nodes: ordered.filter((node) => !masteredIds.has(node.id) && !masteredIds.has(node.label)),
    graph: {
      nodes: ordered,
      edges: graph.edges.filter((edge) => roadmapIds.has(edge.source) && roadmapIds.has(edge.target)),
    },
  }
}

/**
 * Computes a topological DAG layout with barycenter crossing minimization
 * OR a domain-grouped constellation cluster layout.
 */
function computeLayout(nodes, mode = 'flow') {
  if (!nodes.length) {
    return { positions: {}, width: 1080, height: 620, clusters: [], tierHeaders: [] }
  }

  if (mode === 'constellation') {
    const groups = new Map()
    nodes.forEach((node) => {
      const dom = node.domain || 'General'
      if (!groups.has(dom)) groups.set(dom, [])
      groups.get(dom).push(node)
    })

    const domains = [...groups.keys()]
    const cols = Math.min(2, Math.max(1, domains.length))
    const clusterWidth = 540
    const clusterHeight = 380
    const positions = {}
    const clusters = []

    domains.forEach((dom, idx) => {
      const col = idx % cols
      const row = Math.floor(idx / cols)
      const cx = 310 + col * clusterWidth
      const cy = 230 + row * clusterHeight
      const groupNodes = [...groups.get(dom)].sort((a, b) => (levels[a.level] ?? 1) - (levels[b.level] ?? 1))
      const radiusX = Math.max(150, Math.min(210, 110 + groupNodes.length * 16))
      const radiusY = Math.max(105, Math.min(145, 75 + groupNodes.length * 10))

      clusters.push({
        domain: dom,
        color: getDomainColor(dom),
        cx,
        cy,
        rx: radiusX + 95,
        ry: radiusY + 60,
      })

      groupNodes.forEach((node, nIdx) => {
        if (groupNodes.length === 1) {
          positions[node.id] = { x: cx, y: cy }
          return
        }
        const angle = (nIdx / groupNodes.length) * Math.PI * 2 - Math.PI / 2
        positions[node.id] = {
          x: Math.round(cx + Math.cos(angle) * radiusX),
          y: Math.round(cy + Math.sin(angle) * radiusY),
        }
      })
    })

    const rows = Math.ceil(domains.length / cols)
    return {
      positions,
      width: Math.max(1140, cols * clusterWidth + 100),
      height: Math.max(660, rows * clusterHeight + 120),
      clusters,
      tierHeaders: [],
    }
  }

  // Topological Flow Layout (DAG depth layers)
  const nodesById = new Map(nodes.map((n) => [n.id, n]))
  const depthMemo = new Map()
  const visiting = new Set()

  function getDepth(id) {
    if (depthMemo.has(id)) return depthMemo.get(id)
    if (visiting.has(id)) return 0
    visiting.add(id)
    const node = nodesById.get(id)
    if (!node) return 0
    const prereqs = (node.prerequisites || []).filter((p) => nodesById.has(p))
    const d = prereqs.length === 0 ? 0 : Math.max(...prereqs.map(getDepth)) + 1
    visiting.delete(id)
    depthMemo.set(id, d)
    return d
  }

  nodes.forEach((n) => getDepth(n.id))
  const maxDepth = Math.max(...nodes.map((n) => depthMemo.get(n.id) || 0), 0)
  const layers = Array.from({ length: maxDepth + 1 }, () => [])

  nodes.forEach((node) => {
    layers[depthMemo.get(node.id) || 0].push(node)
  })

  // Sort layer 0 by domain so related subjects start grouped
  layers[0].sort((a, b) => a.domain.localeCompare(b.domain) || a.label.localeCompare(b.label))

  const colSpacing = 290
  const rowSpacing = 96
  const maxRows = Math.max(...layers.map((l) => l.length), 1)
  const height = Math.max(620, maxRows * rowSpacing + 140)
  const positions = {}

  // Place layer 0 first
  const layer0Top = (height - (layers[0].length - 1) * rowSpacing) / 2
  layers[0].forEach((node, idx) => {
    positions[node.id] = { x: 155, y: Math.round(layer0Top + idx * rowSpacing) }
  })

  // Barycenter sort subsequent layers based on average prerequisite Y
  for (let d = 1; d <= maxDepth; d++) {
    const layer = layers[d]
    layer.sort((a, b) => {
      const avgY = (n) => {
        const ys = (n.prerequisites || []).map((p) => positions[p]?.y).filter((y) => typeof y === 'number')
        return ys.length ? ys.reduce((s, y) => s + y, 0) / ys.length : height / 2
      }
      return avgY(a) - avgY(b) || a.domain.localeCompare(b.domain)
    })

    const topOffset = (height - (layer.length - 1) * rowSpacing) / 2
    layer.forEach((node, idx) => {
      positions[node.id] = {
        x: 155 + d * colSpacing,
        y: Math.round(topOffset + idx * rowSpacing),
      }
    })
  }

  const tierLabels = ['Foundations', 'Core Concepts', 'Applied Methods', 'Advanced Mastery', 'Specialization']
  const tierHeaders = layers.map((_, d) => ({
    x: 155 + d * colSpacing,
    label: tierLabels[d] || `Tier ${d + 1}`,
  }))

  return {
    positions,
    width: Math.max(1100, (maxDepth + 1) * colSpacing + 120),
    height,
    clusters: [],
    tierHeaders,
  }
}

function edgePath(source, target, mode = 'flow') {
  const halfW = 104
  if (mode === 'constellation') {
    const dx = target.x - source.x
    const dy = target.y - source.y
    const dist = Math.hypot(dx, dy) || 1
    const ux = dx / dist
    const uy = dy / dist
    const sx = source.x + ux * 68
    const sy = source.y + uy * 26
    const tx = target.x - ux * 68
    const ty = target.y - uy * 26
    const mx = (sx + tx) / 2 - uy * 26
    const my = (sy + ty) / 2 + ux * 26
    return `M ${sx} ${sy} Q ${mx} ${my}, ${tx} ${ty}`
  }

  if (Math.abs(source.x - target.x) > 20) {
    const dir = target.x > source.x ? 1 : -1
    const sx = source.x + dir * halfW
    const tx = target.x - dir * halfW
    const cx = (sx + tx) / 2
    return `M ${sx} ${source.y} C ${cx} ${source.y}, ${cx} ${target.y}, ${tx} ${target.y}`
  }

  const direction = source.y < target.y ? 1 : -1
  const startY = source.y + direction * 30
  const endY = target.y - direction * 30
  const bendX = source.x + 135
  return `M ${source.x} ${startY} C ${bendX} ${startY}, ${bendX} ${endY}, ${target.x} ${endY}`
}

async function getResponseData(response) {
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`)
  return data
}

export default function KnowledgeGraphPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuthStore()
  const {
    masteredConcepts: storeMastered,
    customKnowledgeNodes: storeCustomNodes,
    weakTopics,
    saveKnowledgeState,
    profileLoaded,
    hydrateProfile,
  } = usePersonalizationStore()

  const [graph, setGraph] = useState({ nodes: [], edges: [] })
  const [graphStatus, setGraphStatus] = useState('loading')
  const [graphError, setGraphError] = useState('')
  const [graphRetry, setGraphRetry] = useState(0)

  const [goal, setGoal] = useState('machine learning')
  const [search, setSearch] = useState('')
  const [domain, setDomain] = useState('All')
  const [layoutMode, setLayoutMode] = useState('flow') // flow | constellation
  const [focusPathOnly, setFocusPathOnly] = useState(false)

  const [mastered, setMastered] = useState(() => new Set(readLocalMastered()))
  const [path, setPath] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)
  const [loadingPath, setLoadingPath] = useState(false)
  const [pathError, setPathError] = useState('')

  // Pan & zoom viewport state
  const [zoom, setZoom] = useState(0.92)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const panOriginRef = useRef(null)
  const viewportRef = useRef(null)

  useEffect(() => {
    if (user?.id && !profileLoaded) {
      hydrateProfile(user.id)
    }
  }, [user?.id, profileLoaded, hydrateProfile])

  // Sync mastered set from DB store when profile loads
  useEffect(() => {
    if (profileLoaded && Array.isArray(storeMastered)) {
      setMastered((prev) => {
        const merged = new Set([...storeMastered, ...prev])
        try {
          localStorage.setItem(masteryStorageKey, JSON.stringify([...merged]))
        } catch {
          // ignore
        }
        return merged
      })
    }
  }, [profileLoaded, storeMastered])

  useEffect(() => {
    let active = true

    async function loadGraph() {
      setGraphStatus('loading')
      setGraphError('')
      try {
        const queryStr = user?.id ? `?userId=${encodeURIComponent(user.id)}` : ''
        const response = await fetch(`/api/knowledge/graph${queryStr}`)
        const data = await getResponseData(response)
        if (!Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
          throw new Error('The knowledge graph response is incomplete.')
        }
        if (!active) return

        const localGenerated = readLocalGeneratedGraph()
        const dbGenerated = { nodes: storeCustomNodes || [], edges: [] }
        const mergedGraph = mergeGraphs(mergeGraphs(data, dbGenerated), localGenerated)

        setGraph(mergedGraph)
        if (Array.isArray(data.masteredConcepts) && data.masteredConcepts.length > 0) {
          setMastered((prev) => new Set([...prev, ...data.masteredConcepts]))
        }

        const focusQuery = searchParams.get('focus')
        if (focusQuery) {
          setGoal(focusQuery)
          const matched = mergedGraph.nodes.find(
            (n) => n.label.toLowerCase() === focusQuery.toLowerCase() || n.label.toLowerCase().includes(focusQuery.toLowerCase())
          )
          setSelectedId(matched?.id || mergedGraph.nodes.find((n) => n.id === 'machine-learning')?.id || mergedGraph.nodes[0]?.id || null)
        } else {
          setSelectedId((prev) =>
            prev && mergedGraph.nodes.some((n) => n.id === prev)
              ? prev
              : mergedGraph.nodes.find((node) => node.id === 'machine-learning')?.id || mergedGraph.nodes[0]?.id || null
          )
        }
        setGraphStatus('ready')
      } catch (error) {
        if (!active) return
        console.error('Could not load the knowledge graph:', error)
        setGraphError(error.message || 'The knowledge graph could not be loaded.')
        setGraphStatus('error')
      }
    }

    loadGraph()
    return () => { active = false }
  }, [graphRetry, user?.id])

  const { positions, width: graphWidth, height: graphHeight, clusters, tierHeaders } = useMemo(
    () => computeLayout(graph.nodes, layoutMode),
    [graph.nodes, layoutMode]
  )

  const selected = graph.nodes.find((node) => node.id === selectedId)
  const dependents = useMemo(
    () => (selected ? graph.nodes.filter((node) => node.prerequisites?.includes(selected.id)) : []),
    [graph.nodes, selected]
  )

  const activeNodeId = hoveredId || selectedId
  const activeNode = graph.nodes.find((n) => n.id === activeNodeId)
  const activeDependents = useMemo(
    () => (activeNode ? graph.nodes.filter((node) => node.prerequisites?.includes(activeNode.id)) : []),
    [graph.nodes, activeNode]
  )

  const related = useMemo(
    () =>
      new Set(
        [activeNode?.id, ...(activeNode?.prerequisites || []), ...activeDependents.map((node) => node.id)].filter(Boolean)
      ),
    [activeNode, activeDependents]
  )

  const pathIds = useMemo(
    () => new Set(path?.roadmapNodeIds || path?.nodes?.map((node) => node.id) || []),
    [path]
  )

  const pathOrderIndex = useMemo(() => {
    const map = new Map()
    ;(path?.roadmapNodeIds || []).forEach((id, idx) => map.set(id, idx + 1))
    return map
  }, [path])

  // Match Dashboard weak topics onto graph nodes
  const weakNodeMap = useMemo(() => {
    const map = new Map()
    graph.nodes.forEach((node) => {
      const nodeLabel = node.label.toLowerCase()
      const match = (weakTopics || []).find((wt) => {
        const topic = (wt.topic || '').toLowerCase()
        return topic && (nodeLabel.includes(topic) || topic.includes(nodeLabel))
      })
      if (match) map.set(node.id, match)
    })
    return map
  }, [graph.nodes, weakTopics])

  const query = search.trim().toLowerCase()
  const visible = useCallback(
    (node) => {
      const domainOk = domain === 'All' || node.domain === domain
      const searchOk = !query || `${node.label} ${node.domain} ${node.level} ${node.description || ''}`.toLowerCase().includes(query)
      const focusOk = !focusPathOnly || (pathIds.size > 0 ? pathIds.has(node.id) : related.has(node.id))
      return domainOk && searchOk && focusOk
    },
    [domain, query, focusPathOnly, pathIds, related]
  )

  const domains = useMemo(() => ['All', ...new Set(graph.nodes.map((node) => node.domain))], [graph.nodes])

  const toggleMastered = (id) => {
    setMastered((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      const arr = [...next]
      try {
        localStorage.setItem(masteryStorageKey, JSON.stringify(arr))
      } catch {
        // ignore
      }
      if (user?.id) {
        saveKnowledgeState(user.id, { masteredConcepts: arr })
      }
      return next
    })
  }

  const resetViewport = useCallback(() => {
    setZoom(0.92)
    setPan({ x: 0, y: 0 })
  }, [])

  const centerOnNodes = useCallback(
    (ids) => {
      const pts = ids.map((id) => positions[id]).filter(Boolean)
      if (!pts.length || !viewportRef.current) return
      const rect = viewportRef.current.getBoundingClientRect()
      const avgX = pts.reduce((s, p) => s + p.x, 0) / pts.length
      const avgY = pts.reduce((s, p) => s + p.y, 0) / pts.length
      const scaleX = rect.width / graphWidth
      const scaleY = rect.height / graphHeight
      const baseScale = Math.min(scaleX, scaleY)
      const targetZoom = 1.05
      setZoom(targetZoom)
      setPan({
        x: Math.round((graphWidth / 2 - avgX) * baseScale * targetZoom * 0.45),
        y: Math.round((graphHeight / 2 - avgY) * baseScale * targetZoom * 0.45),
      })
    },
    [positions, graphWidth, graphHeight]
  )

  const generatePath = async (nextGoal = goal) => {
    const destination = nextGoal.trim()
    if (!destination || loadingPath) return
    const localPath = buildLocalGraphPath(graph, destination, mastered)
    if (localPath) {
      setGoal(localPath.goal)
      setPath(localPath)
      setPathError('')
      setSelectedId(localPath.roadmapNodeIds[localPath.roadmapNodeIds.length - 1])
      centerOnNodes(localPath.roadmapNodeIds)
      return
    }

    setGoal(destination)
    setLoadingPath(true)
    setPathError('')

    try {
      const response = await fetch('/api/knowledge/path', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: destination, mastered: [...mastered], userId: user?.id }),
      })
      const data = await getResponseData(response)
      setPath(data)

      let nextGraph = graph
      if (data.generated && data.graph) {
        nextGraph = mergeGraphs(graph, data.graph)
        setGraph(nextGraph)
        saveLocalGeneratedGraph(nextGraph)
        if (user?.id) {
          const customNodes = nextGraph.nodes.filter((n) => n.id.startsWith('generated-'))
          saveKnowledgeState(user.id, { customKnowledgeNodes: customNodes })
        }
      }

      const goalNode = data.graph?.nodes?.find((node) => node.label.toLowerCase() === data.goal.toLowerCase())
      if (goalNode) setSelectedId(goalNode.id)
      else if (data.nodes?.length) setSelectedId(data.nodes[data.nodes.length - 1].id)
    } catch (error) {
      console.error('Could not generate the learning path:', error)
      setPathError(error.message || 'The learning path could not be generated.')
    } finally {
      setLoadingPath(false)
    }
  }

  const clearCustomNodes = () => {
    const baseNodes = graph.nodes.filter((n) => !n.id.startsWith('generated-'))
    const baseIds = new Set(baseNodes.map((n) => n.id))
    const baseEdges = graph.edges.filter((e) => baseIds.has(e.source) && baseIds.has(e.target))
    setGraph({ nodes: baseNodes, edges: baseEdges })
    setPath(null)
    setFocusPathOnly(false)
    saveLocalGeneratedGraph({ nodes: [], edges: [] })
    if (user?.id) {
      saveKnowledgeState(user.id, { customKnowledgeNodes: [] })
    }
    if (selectedId && !baseIds.has(selectedId)) {
      setSelectedId(baseNodes[0]?.id || null)
    }
  }

  // Pointer pan handlers
  const handlePointerDown = (e) => {
    if (e.target.closest('[data-node-interactive="true"]')) return
    setIsPanning(true)
    panOriginRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
  }

  const handlePointerMove = (e) => {
    if (!isPanning || !panOriginRef.current) return
    setPan({
      x: e.clientX - panOriginRef.current.x,
      y: e.clientY - panOriginRef.current.y,
    })
  }

  const handlePointerUp = () => {
    setIsPanning(false)
    panOriginRef.current = null
  }

  const handleWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 4) return
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.08 : 0.08
    setZoom((z) => Math.max(0.55, Math.min(1.9, Number((z + delta).toFixed(2)))))
  }

  // Readiness check for selected node
  const selectedPrereqsRemaining = useMemo(() => {
    if (!selected) return []
    return (selected.prerequisites || []).filter((id) => !mastered.has(id))
  }, [selected, mastered])

  const quickTopics = useMemo(() => {
    const weakNames = (weakTopics || []).slice(0, 2).map((w) => w.topic).filter(Boolean)
    const curated = ['Linear Regression', 'Neural Networks', 'Quantum Mechanics', 'Organic Synthesis']
    return [...new Set([...weakNames, ...curated])].slice(0, 5)
  }, [weakTopics])

  const masteredPercent = graph.nodes.length ? Math.round((mastered.size / graph.nodes.length) * 100) : 0
  const hasCustomNodes = graph.nodes.some((n) => n.id.startsWith('generated-'))

  return (
    <div className="min-h-screen bg-dark-900 px-4 pb-12 pt-20 sm:px-6">
      <div className="mx-auto max-w-[1440px]">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
        >
          <div>
            <p className="mb-1.5 text-xs font-bold tracking-[0.2em] text-accent-cyan">
              ADAPTIVE KNOWLEDGE GRAPH
            </p>
            <h1 className="text-3xl font-bold">
              <span className="gradient-text">Concept</span> Constellation &amp; Roadmap
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-dark-300">
              Your prerequisite map syncs with your solved problems, weak areas, and mastery progress. Drag to pan, inspect nodes, or generate AI roadmaps for any topic.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="rounded-xl border border-accent-emerald/25 bg-dark-800/90 px-4 py-2.5 flex items-center gap-3">
              <div>
                <span className="text-dark-400 block text-[10px] uppercase tracking-wider">Mastery</span>
                <b className="text-sm text-accent-emerald">{mastered.size}</b>
                <span className="text-dark-400"> / {graph.nodes.length} ({masteredPercent}%)</span>
              </div>
              <div className="w-16 h-2 rounded-full bg-dark-700 overflow-hidden">
                <div className="h-full bg-accent-emerald transition-all" style={{ width: `${masteredPercent}%` }} />
              </div>
            </div>

            <div className="rounded-xl border border-dark-600 bg-dark-800/90 px-4 py-2.5">
              <span className="text-dark-400 block text-[10px] uppercase tracking-wider">Edges</span>
              <b className="text-sm text-accent-cyan">{graph.edges.length}</b>
              <span className="text-dark-400"> links</span>
            </div>

            {weakNodeMap.size > 0 && (
              <div className="rounded-xl border border-accent-amber/30 bg-accent-amber/10 px-4 py-2.5">
                <span className="text-accent-amber block text-[10px] uppercase tracking-wider font-semibold">Needs Review</span>
                <b className="text-sm text-white">{weakNodeMap.size}</b>
                <span className="text-dark-300"> weak topics</span>
              </div>
            )}
          </div>
        </motion.div>

        {graphStatus === 'loading' && (
          <div className="card p-12 text-center text-dark-300" role="status">
            Building your personalized knowledge graph…
          </div>
        )}

        {graphStatus === 'error' && (
          <div className="card p-8 text-center" role="alert">
            <p className="text-accent-rose">{graphError}</p>
            <button type="button" onClick={() => setGraphRetry((a) => a + 1)} className="btn-secondary mt-4">
              Try again
            </button>
          </div>
        )}

        {graphStatus === 'ready' && (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            {/* Interactive Graph Canvas */}
            <section className="card overflow-hidden flex flex-col border border-accent-blue/20 bg-[#0d0e18]">
              {/* Top Controls Bar */}
              <div className="flex flex-col gap-3 border-b border-dark-700/80 bg-dark-800/70 p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-2.5">
                  <label className="relative min-w-[200px] flex-1">
                    <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dark-400" />
                    <span className="sr-only">Search concepts</span>
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="input-field pl-10 !py-2 text-sm"
                      placeholder="Search any concept or domain…"
                    />
                  </label>

                  {/* Layout Mode Switcher */}
                  <div className="inline-flex rounded-xl bg-dark-900/90 p-1 border border-dark-600/80">
                    <button
                      type="button"
                      onClick={() => { setLayoutMode('flow'); resetViewport() }}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                        layoutMode === 'flow' ? 'gradient-bg text-white shadow' : 'text-dark-300 hover:text-white'
                      }`}
                    >
                      <RiMindMap /> Flow
                    </button>
                    <button
                      type="button"
                      onClick={() => { setLayoutMode('constellation'); resetViewport() }}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                        layoutMode === 'constellation' ? 'gradient-bg text-white shadow' : 'text-dark-300 hover:text-white'
                      }`}
                    >
                      <RiCompass3Line /> Constellation
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFocusPathOnly((v) => !v)}
                    aria-pressed={focusPathOnly}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition-all ${
                      focusPathOnly
                        ? 'border-accent-violet/50 bg-accent-violet/20 text-accent-violet'
                        : 'border-dark-600 bg-dark-800 text-dark-300 hover:text-white'
                    }`}
                    title="Focus only on active roadmap or selected connections"
                  >
                    <RiEyeLine /> Focus
                  </button>
                </div>

                {/* Domain Filter Pills */}
                <div className="flex flex-wrap gap-1.5" aria-label="Filter by subject">
                  {domains.map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setDomain(item)}
                      aria-pressed={domain === item}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                        domain === item
                          ? 'bg-accent-blue text-white shadow-sm'
                          : 'bg-dark-700/80 text-dark-300 hover:text-white'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pan/Zoom SVG Stage */}
              <div
                ref={viewportRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onWheel={handleWheel}
                className={`relative h-[620px] w-full overflow-hidden select-none bg-dots ${
                  isPanning ? 'cursor-grabbing' : 'cursor-grab'
                }`}
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 20% 20%, rgba(99,102,241,0.12), transparent 45%), radial-gradient(circle at 80% 75%, rgba(6,182,212,0.1), transparent 45%), radial-gradient(rgba(99, 102, 241, 0.14) 1px, transparent 1px)',
                  backgroundSize: '100% 100%, 100% 100%, 24px 24px',
                }}
              >
                <div
                  className="w-full h-full flex items-center justify-center transition-transform duration-75 ease-out"
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                >
                  <svg
                    viewBox={`0 0 ${graphWidth} ${graphHeight}`}
                    className="h-full w-full overflow-visible"
                    role="group"
                    aria-label="Interactive prerequisite knowledge graph"
                  >
                    <defs>
                      <filter id="kg-glow-emerald" x="-30%" y="-30%" width="160%" height="160%">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                      <filter id="kg-glow-cyan" x="-30%" y="-30%" width="160%" height="160%">
                        <feGaussianBlur stdDeviation="5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                      <marker id="knowledge-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                        <path d="M0,0 L7,3.5 L0,7Z" fill="#475569" />
                      </marker>
                      <marker id="knowledge-arrow-cyan" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                        <path d="M0,0 L8,4 L0,8Z" fill="#22d3ee" />
                      </marker>
                      <marker id="knowledge-arrow-violet" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                        <path d="M0,0 L8,4 L0,8Z" fill="#a78bfa" />
                      </marker>
                    </defs>

                    {/* Tier Headers (Flow mode) */}
                    {layoutMode === 'flow' &&
                      tierHeaders.map((tier) => (
                        <g key={tier.label} aria-hidden="true">
                          <line
                            x1={tier.x}
                            y1={36}
                            x2={tier.x}
                            y2={graphHeight - 20}
                            stroke="rgba(99,102,241,0.08)"
                            strokeDasharray="4 6"
                          />
                          <text
                            x={tier.x}
                            y={24}
                            textAnchor="middle"
                            fill="#64748b"
                            fontSize="11"
                            fontWeight="700"
                            letterSpacing="1.6"
                          >
                            {tier.label.toUpperCase()}
                          </text>
                        </g>
                      ))}

                    {/* Cluster Nebulae (Constellation mode) */}
                    {layoutMode === 'constellation' &&
                      clusters.map((cluster) => (
                        <g key={cluster.domain} aria-hidden="true">
                          <ellipse
                            cx={cluster.cx}
                            cy={cluster.cy}
                            rx={cluster.rx}
                            ry={cluster.ry}
                            fill={cluster.color}
                            fillOpacity="0.05"
                            stroke={cluster.color}
                            strokeOpacity="0.22"
                            strokeDasharray="6 6"
                          />
                          <text
                            x={cluster.cx}
                            y={cluster.cy - cluster.ry + 22}
                            textAnchor="middle"
                            fill={cluster.color}
                            fontSize="12"
                            fontWeight="800"
                            letterSpacing="1.5"
                          >
                            {cluster.domain.toUpperCase()}
                          </text>
                        </g>
                      ))}

                    {/* Edges */}
                    <g aria-hidden="true">
                      {graph.edges.map((edge) => {
                        const source = positions[edge.source]
                        const target = positions[edge.target]
                        if (!source || !target) return null
                        const srcNode = graph.nodes.find((n) => n.id === edge.source)
                        const tgtNode = graph.nodes.find((n) => n.id === edge.target)
                        if (focusPathOnly && (!visible(srcNode) || !visible(tgtNode))) return null

                        const highlight = related.has(edge.source) && related.has(edge.target)
                        const inPath = pathIds.has(edge.source) && pathIds.has(edge.target)
                        const bothMastered = mastered.has(edge.source) && mastered.has(edge.target)
                        const d = edgePath(source, target, layoutMode)

                        return (
                          <g key={`${edge.source}-${edge.target}`}>
                            <path
                              d={d}
                              fill="none"
                              stroke={
                                inPath
                                  ? '#a78bfa'
                                  : highlight
                                  ? '#22d3ee'
                                  : bothMastered
                                  ? '#10b981'
                                  : '#475569'
                              }
                              strokeWidth={inPath ? 2.8 : highlight ? 2.4 : 1.25}
                              strokeOpacity={inPath || highlight ? 0.9 : bothMastered ? 0.45 : 0.28}
                              markerEnd={`url(#${
                                inPath
                                  ? 'knowledge-arrow-violet'
                                  : highlight
                                  ? 'knowledge-arrow-cyan'
                                  : 'knowledge-arrow'
                              })`}
                            />
                            {(inPath || highlight) && (
                              <path
                                d={d}
                                fill="none"
                                stroke={inPath ? '#c4b5fd' : '#67e8f9'}
                                strokeWidth={2}
                                strokeOpacity={0.85}
                                className="knowledge-edge-flow"
                              />
                            )}
                          </g>
                        )
                      })}
                    </g>

                    {/* Nodes */}
                    {graph.nodes.map((node) => {
                      const point = positions[node.id]
                      if (!point) return null
                      const chosen = node.id === selectedId
                      const done = mastered.has(node.id)
                      const weakMatch = weakNodeMap.get(node.id)
                      const inPath = pathIds.has(node.id)
                      const stepNum = pathOrderIndex.get(node.id)
                      const prereqsMet = (node.prerequisites || []).every((p) => mastered.has(p))
                      const nodeVisible = visible(node)
                      const color = getDomainColor(node.domain)
                      const label = node.label.length > 21 ? `${node.label.slice(0, 20)}…` : node.label

                      const cardWidth = 208
                      const cardHeight = 62
                      const x0 = point.x - cardWidth / 2
                      const y0 = point.y - cardHeight / 2

                      return (
                        <g
                          key={node.id}
                          data-node-interactive="true"
                          tabIndex="0"
                          role="button"
                          aria-label={`Select ${node.label}`}
                          aria-pressed={chosen}
                          onClick={() => setSelectedId(node.id)}
                          onMouseEnter={() => setHoveredId(node.id)}
                          onMouseLeave={() => setHoveredId(null)}
                          onFocus={() => setSelectedId(node.id)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              setSelectedId(node.id)
                            }
                          }}
                          className="cursor-pointer outline-none transition-opacity duration-200"
                          opacity={nodeVisible ? 1 : 0.14}
                        >
                          {/* Selection / Active Path Outer Halo */}
                          {(chosen || inPath) && (
                            <rect
                              x={x0 - 6}
                              y={y0 - 6}
                              width={cardWidth + 12}
                              height={cardHeight + 12}
                              rx="18"
                              fill={inPath && !chosen ? '#8b5cf6' : color}
                              opacity={chosen ? 0.22 : 0.12}
                              filter={chosen ? 'url(#kg-glow-cyan)' : undefined}
                            />
                          )}

                          {/* Weak Area Pulse Ring */}
                          {weakMatch && !done && (
                            <rect
                              x={x0 - 3}
                              y={y0 - 3}
                              width={cardWidth + 6}
                              height={cardHeight + 6}
                              rx="16"
                              fill="none"
                              stroke="#f59e0b"
                              strokeWidth="1.5"
                              strokeDasharray="4 4"
                              opacity="0.75"
                            />
                          )}

                          {/* Main Card Body */}
                          <rect
                            x={x0}
                            y={y0}
                            width={cardWidth}
                            height={cardHeight}
                            rx="14"
                            fill={done ? '#0e2d29' : chosen ? '#1b1d35' : '#131422'}
                            stroke={
                              chosen
                                ? color
                                : done
                                ? '#10b981'
                                : inPath
                                ? '#a78bfa'
                                : prereqsMet
                                ? 'rgba(34,211,238,0.45)'
                                : '#2b2d4a'
                            }
                            strokeWidth={chosen ? 2.4 : done || inPath ? 1.7 : 1.2}
                          />

                          {/* Left Domain Accent Strip */}
                          <rect
                            x={x0 + 6}
                            y={y0 + 12}
                            width="4"
                            height={cardHeight - 24}
                            rx="2"
                            fill={done ? '#10b981' : color}
                          />

                          {/* Status Orb */}
                          <circle
                            cx={x0 + 28}
                            cy={point.y}
                            r="11"
                            fill={done ? '#10b981' : prereqsMet ? color : '#282942'}
                            fillOpacity={done || prereqsMet ? 0.95 : 0.9}
                          />
                          {done ? (
                            <path
                              d={`M ${x0 + 23.5} ${point.y} l3 3 l6 -7`}
                              fill="none"
                              stroke="#052e23"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          ) : (
                            <circle cx={x0 + 28} cy={point.y} r="3.5" fill="#0d0e18" opacity="0.75" />
                          )}

                          {/* Concept Title & Domain */}
                          <text x={x0 + 48} y={point.y - 4} fill="#f8fafc" fontSize="12.5" fontWeight="700">
                            {label}
                          </text>
                          <text x={x0 + 48} y={point.y + 13} fill={color} fontSize="9.5" fontWeight="600">
                            {node.domain} · {node.level}
                          </text>

                          {/* Roadmap Step Badge */}
                          {stepNum && (
                            <g transform={`translate(${x0 + cardWidth - 10}, ${y0 + 4})`}>
                              <circle r="10" fill="#8b5cf6" stroke="#0d0e18" strokeWidth="2" />
                              <text
                                textAnchor="middle"
                                y="3.5"
                                fill="#ffffff"
                                fontSize="9.5"
                                fontWeight="800"
                              >
                                {stepNum}
                              </text>
                            </g>
                          )}

                          {/* Weak Topic Badge */}
                          {weakMatch && !done && (
                            <g transform={`translate(${x0 + cardWidth - 36}, ${y0 - 2})`}>
                              <rect x="-24" y="-8" width="52" height="16" rx="8" fill="#f59e0b" />
                              <text x="2" y="3" textAnchor="middle" fill="#0a0a0f" fontSize="8.5" fontWeight="800">
                                REVIEW
                              </text>
                            </g>
                          )}
                        </g>
                      )
                    })}

                    {query && !graph.nodes.some(visible) && (
                      <text x={graphWidth / 2} y={graphHeight / 2} textAnchor="middle" fill="#8888b3" fontSize="15">
                        No concepts match these filters.
                      </text>
                    )}
                  </svg>
                </div>

                {/* Floating Pan/Zoom HUD */}
                <div className="absolute bottom-4 left-4 flex items-center gap-1.5 rounded-xl border border-dark-600/80 bg-dark-900/90 p-1.5 backdrop-blur-md shadow-xl">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.9, Number((z + 0.15).toFixed(2))))}
                    className="rounded-lg p-1.5 text-dark-200 hover:bg-dark-700 hover:text-white"
                    title="Zoom in"
                  >
                    <RiAddLine />
                  </button>
                  <span className="px-2 text-xs font-mono text-dark-300">{Math.round(zoom * 100)}%</span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
                    className="rounded-lg p-1.5 text-dark-200 hover:bg-dark-700 hover:text-white"
                    title="Zoom out"
                  >
                    <RiSubtractLine />
                  </button>
                  <button
                    type="button"
                    onClick={resetViewport}
                    className="rounded-lg p-1.5 text-dark-200 hover:bg-dark-700 hover:text-white"
                    title="Reset view"
                  >
                    <RiFullscreenExitLine />
                  </button>
                </div>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dark-700/80 bg-dark-800/60 px-5 py-3.5 text-xs text-dark-300">
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-accent-emerald" /> Mastered</span>
                  <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-accent-cyan" /> Ready to learn</span>
                  <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-accent-amber" /> Needs review</span>
                  <span className="flex items-center gap-2"><i className="h-0.5 w-5 bg-accent-violet" /> Active roadmap</span>
                </div>
                {hasCustomNodes && (
                  <button
                    type="button"
                    onClick={clearCustomNodes}
                    className="inline-flex items-center gap-1 text-dark-400 hover:text-accent-rose transition-colors"
                  >
                    <RiDeleteBin6Line /> Clear AI nodes
                  </button>
                )}
              </div>
            </section>

            {/* Right Sidebar: Concept Focus + Adaptive AI Roadmap */}
            <aside className="space-y-6">
              {/* Concept Inspector */}
              <section className="card p-5 border border-accent-blue/15">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <RiFocus3Line className="text-accent-cyan" />
                    <h2 className="font-bold">Concept Focus</h2>
                  </div>
                  {selected && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        mastered.has(selected.id)
                          ? 'bg-accent-emerald/15 text-accent-emerald'
                          : selectedPrereqsRemaining.length === 0
                          ? 'bg-accent-cyan/15 text-accent-cyan'
                          : 'bg-dark-700 text-dark-300'
                      }`}
                    >
                      {mastered.has(selected.id)
                        ? 'Mastered'
                        : selectedPrereqsRemaining.length === 0
                        ? 'Unlocked'
                        : `${selectedPrereqsRemaining.length} prereq left`}
                    </span>
                  )}
                </div>

                {selected ? (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-bold text-white">{selected.label}</h3>
                        <p className="mt-1 text-xs font-medium" style={{ color: getDomainColor(selected.domain) }}>
                          {selected.domain} · {selected.level}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleMastered(selected.id)}
                        aria-label={
                          mastered.has(selected.id)
                            ? `Mark ${selected.label} as not mastered`
                            : `Mark ${selected.label} as mastered`
                        }
                        aria-pressed={mastered.has(selected.id)}
                        className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-1.5 transition-all ${
                          mastered.has(selected.id)
                            ? 'bg-accent-emerald text-dark-900 shadow-lg shadow-accent-emerald/20'
                            : 'bg-dark-700 text-dark-200 hover:bg-dark-600'
                        }`}
                      >
                        <RiCheckLine /> {mastered.has(selected.id) ? 'Mastered' : 'Mark Done'}
                      </button>
                    </div>

                    {weakNodeMap.get(selected.id) && (
                      <div className="mt-3 rounded-xl border border-accent-amber/30 bg-accent-amber/10 px-3 py-2 text-xs text-accent-amber">
                        Flagged in your weak areas ({Math.round((weakNodeMap.get(selected.id).errorRate || 0) * 100)}% error rate). Practice this concept!
                      </div>
                    )}

                    {selected.description && (
                      <p className="mt-3 text-sm leading-relaxed text-dark-200">{selected.description}</p>
                    )}

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-dark-700/50 p-3 border border-dark-600/50">
                        <p className="text-xl font-bold">{selected.prerequisites?.length || 0}</p>
                        <p className="text-[11px] text-dark-400">prerequisites</p>
                      </div>
                      <div className="rounded-xl bg-dark-700/50 p-3 border border-dark-600/50">
                        <p className="text-xl font-bold">{dependents.length}</p>
                        <p className="text-[11px] text-dark-400">unlocks next</p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-dark-400">Required first</p>
                      {selected.prerequisites?.length ? (
                        <div className="flex flex-wrap gap-1.5">
                          {selected.prerequisites.map((id) => {
                            const node = graph.nodes.find((item) => item.id === id)
                            const isDone = mastered.has(id)
                            return (
                              <button
                                type="button"
                                key={id}
                                onClick={() => node && setSelectedId(id)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                                  isDone
                                    ? 'bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/30'
                                    : 'bg-dark-700 text-dark-200 hover:bg-dark-600'
                                }`}
                              >
                                {isDone && <RiCheckLine />}
                                {node?.label || id}
                              </button>
                            )
                          })}
                        </div>
                      ) : (
                        <p className="text-sm text-accent-emerald">No prerequisites — you can begin right here.</p>
                      )}
                    </div>

                    {dependents.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-dark-400">Unlocks</p>
                        <div className="flex flex-wrap gap-1.5">
                          {dependents.map((node) => (
                            <button
                              type="button"
                              key={node.id}
                              onClick={() => setSelectedId(node.id)}
                              className="rounded-lg bg-dark-700 px-2.5 py-1.5 text-xs text-dark-200 hover:bg-dark-600"
                            >
                              {node.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="mt-5 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => generatePath(selected.label)}
                        disabled={loadingPath}
                        className="btn-secondary flex w-full items-center justify-center gap-2 text-sm !py-2.5 disabled:opacity-60"
                      >
                        <RiRouteLine /> Map prerequisite path
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/solve?q=${encodeURIComponent(
                                `Explain ${selected.label} clearly and solve a practical example problem.`
                              )}`
                            )
                          }
                          className="rounded-xl bg-accent-blue/15 border border-accent-blue/30 text-accent-cyan hover:bg-accent-blue/25 px-3 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <RiFlashlightLine /> Practice
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/exam?topic=${encodeURIComponent(selected.label)}&subject=${encodeURIComponent(
                                domainToExamSubject(selected.domain)
                              )}&question=${encodeURIComponent(`Assessment on ${selected.label}`)}`
                            )
                          }
                          className="rounded-xl bg-accent-violet/15 border border-accent-violet/30 text-accent-violet hover:bg-accent-violet/25 px-3 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <RiClipboardLine /> Take Quiz
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-dark-400">Select any concept node to inspect its dependencies and actions.</p>
                )}
              </section>

              {/* AI Roadmap Generator */}
              <section className="card p-5 border border-accent-violet/15">
                <div className="mb-3 flex items-center gap-2">
                  <RiSparklingLine className="text-accent-violet" />
                  <h2 className="font-bold">AI Roadmap Generator</h2>
                </div>
                <p className="text-xs text-dark-400 mb-3">
                  Enter any topic or pick one below to dynamically expand your knowledge graph.
                </p>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {quickTopics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => generatePath(topic)}
                      className="rounded-lg bg-dark-700/80 hover:bg-dark-600 px-2.5 py-1 text-[11px] text-dark-200 transition-colors"
                    >
                      + {topic}
                    </button>
                  ))}
                </div>

                <label htmlFor="learning-goal" className="sr-only">Any concept or skill</label>
                <input
                  id="learning-goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && generatePath()}
                  className="input-field mb-3 text-sm"
                  placeholder="e.g. Transformer Architecture"
                />
                <button
                  type="button"
                  onClick={() => generatePath()}
                  disabled={loadingPath || !goal.trim()}
                  className="btn-primary w-full !py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loadingPath ? 'Generating AI roadmap…' : 'Generate roadmap'}
                </button>

                {pathError && <p className="mt-3 text-xs text-accent-rose" role="alert">{pathError}</p>}

                {path && !pathError && (
                  <div className="mt-5 border-t border-dark-700 pt-4">
                    {path.found ? (
                      <>
                        <p className="mb-2 text-xs text-dark-300">
                          Remaining steps for <span className="font-semibold text-white">{path.goal}</span>:
                        </p>
                        {path.generated && (
                          <p className="mb-3 inline-flex rounded-full border border-accent-violet/30 bg-accent-violet/10 px-2.5 py-1 text-[11px] font-semibold text-accent-violet">
                            AI-generated · synced to profile
                          </p>
                        )}
                        {path.nodes.length > 0 ? (
                          <ol className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                            {path.nodes.map((node, index) => (
                              <li key={node.id}>
                                <button
                                  type="button"
                                  onClick={() => setSelectedId(node.id)}
                                  className="group flex w-full gap-2.5 text-left p-2 rounded-xl hover:bg-dark-700/50 transition-colors"
                                >
                                  <span className="gradient-bg flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white">
                                    {index + 1}
                                  </span>
                                  <span>
                                    <span className="block text-sm font-semibold group-hover:text-accent-cyan">{node.label}</span>
                                    <span className="text-[11px] text-dark-400">{node.domain} · {node.level}</span>
                                    {node.description && (
                                      <span className="mt-0.5 block text-xs leading-relaxed text-dark-400">{node.description}</span>
                                    )}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p className="text-sm text-accent-emerald">You’ve mastered every prerequisite on this path!</p>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-accent-amber">No roadmap was returned for that topic. Try a more specific concept name.</p>
                    )}
                  </div>
                )}
              </section>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
