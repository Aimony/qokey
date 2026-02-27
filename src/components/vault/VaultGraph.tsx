import { useEffect, useRef, useState, useMemo } from 'react'
import { Select, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { EntryMeta, VaultFolder } from '../../types'
import * as d3 from 'd3'

const { Text } = Typography

interface VaultGraphProps {
  entries: EntryMeta[]
  folders: VaultFolder[]
}

type GroupByOption = 'folder' | 'title' | 'username' | 'email' | 'date'

interface GraphNode extends d3.SimulationNodeDatum {
  id: string
  label: string
  color: string
  isGroup: boolean
  radius: number
  entryData?: EntryMeta
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode
  target: string | GraphNode
}

export function VaultGraph({ entries, folders }: VaultGraphProps) {
  const { t } = useTranslation()
  const [groupBy, setGroupBy] = useState<GroupByOption>('folder')
  const [hoverDetail, setHoverDetail] = useState<any>(null)

  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const simulationRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(null)

  // 1. 根据数据重建节点与连线数据
  const { nodes, links } = useMemo(() => {
    if (!entries || entries.length === 0) return { nodes: [], links: [] }

    const groups = new Map<string, EntryMeta[]>()

    entries.forEach((entry) => {
      let key = ''
      switch (groupBy) {
        case 'folder':
          const folder = folders.find((f) => f.id === entry.folder_id)
          key = folder ? folder.name : 'Uncategorized'
          break
        case 'title':
          key = entry.title || 'Untitled'
          break
        case 'username':
          key = entry.username || 'No Username'
          break
        case 'email':
          key = entry.email || 'No Email'
          break
        case 'date':
          const d = new Date(entry.created_at * 1000)
          key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
          break
      }
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      groups.get(key)!.push(entry)
    })

    const colorScale = d3.scaleOrdinal(d3.schemeCategory10)
    const resultNodes: GraphNode[] = []
    const resultLinks: GraphLink[] = []

    groups.forEach((groupEntries, groupName) => {
      const groupNodeId = `group_${groupName}`
      const groupColor = colorScale(groupName)

      const groupRadius = 15 + Math.min(groupEntries.length * 1.5, 25)
      resultNodes.push({
        id: groupNodeId,
        label: groupName,
        color: groupColor,
        isGroup: true,
        radius: groupRadius
      })

      groupEntries.forEach((entry) => {
        const entryNodeId = `entry_${entry.id}`
        // 避免重复推入相同子节点（例如按不同维度时如果有重复项）
        if (!resultNodes.find((n) => n.id === entryNodeId)) {
          resultNodes.push({
            id: entryNodeId,
            label: entry.title,
            color: groupColor,
            isGroup: false,
            radius: 8,
            entryData: entry
          })
        }

        resultLinks.push({
          source: groupNodeId,
          target: entryNodeId
        })
      })
    })

    return { nodes: resultNodes, links: resultLinks }
  }, [entries, folders, groupBy])

  // 2. 初始化与更新 D3 画布和事件绑定
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || nodes.length === 0) return

    const container = containerRef.current
    const width = container.clientWidth
    const height = container.clientHeight

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove() // Clear previous render

    svg
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', [0, 0, width, height])
      .attr('style', 'max-width: 100%; height: auto;')

    const g = svg.append('g')

    // 添加缩放支持
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (e) => {
        g.attr('transform', e.transform)
      })
    svg.call(zoom)
    // 初始居中/缩放可视情况调整
    svg.call(zoom.transform, d3.zoomIdentity.translate(width / 2, height / 2).scale(0.8))

    // 绘制连线
    const link = g
      .append('g')
      .attr('stroke', 'var(--border-color, #d9d9d9)')
      .attr('stroke-opacity', 0.6)
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke-width', 1.5)

    // 绘制节点
    const node = g
      .append('g')
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)
      .selectAll('circle')
      .data(nodes)
      .join('circle')
      .attr('r', (d) => d.radius)
      .attr('fill', (d) => d.color)
      .style('cursor', 'pointer')
      .call(drag(simulationRef) as any)

    // 绘制节点标签 (只为Group显示标签，也可自选)
    const labels = g
      .append('g')
      .attr('class', 'labels')
      .selectAll('text')
      .data(nodes.filter((d) => d.isGroup))
      .join('text')
      .attr('dx', 0)
      .attr('dy', (d) => d.radius + 12)
      .attr('text-anchor', 'middle')
      .text((d) => d.label)
      .style('fill', 'var(--text-primary, #333)')
      .style('font-size', '12px')
      .style('pointer-events', 'none')

    // 交互事件
    node
      .on('mouseover', (event, d) => {
        d3.select(event.currentTarget)
          .attr('stroke', 'var(--text-primary, #000)')
          .attr('stroke-width', 3)
        if (d.isGroup) {
          setHoverDetail({
            title: d.label,
            type: 'Group'
          })
        } else {
          setHoverDetail({
            title: d.entryData?.title,
            username: d.entryData?.username,
            email: d.entryData?.email,
            type: 'Entry'
          })
        }
      })
      .on('mouseout', (event) => {
        d3.select(event.currentTarget).attr('stroke', '#fff').attr('stroke-width', 1.5)
        setHoverDetail(null)
      })

    // 设置物理引擎 Simulation
    const simulation = d3
      .forceSimulation(nodes)
      .force(
        'link',
        d3
          .forceLink(links)
          .id((d: any) => d.id)
          .distance(30)
      )
      .force(
        'charge',
        d3.forceManyBody().strength((d: any) => -d.radius * 3 - 50)
      ) // 互斥力
      .force(
        'collide',
        d3
          .forceCollide()
          .radius((d: any) => d.radius + 2)
          .iterations(2)
      ) // 防重叠碰撞
      .force('x', d3.forceX())
      .force('y', d3.forceY())

    // 内部 Drag 处理函数
    function drag(simRef: React.MutableRefObject<any>) {
      function dragstarted(event: any, d: any) {
        if (!event.active) simRef.current?.alphaTarget(0.3).restart()
        d.fx = d.x
        d.fy = d.y
      }
      function dragged(event: any, d: any) {
        d.fx = event.x
        d.fy = event.y
      }
      function dragended(event: any, d: any) {
        if (!event.active) simRef.current?.alphaTarget(0)
        d.fx = null
        d.fy = null
      }
      return d3.drag().on('start', dragstarted).on('drag', dragged).on('end', dragended)
    }

    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y)

      node.attr('cx', (d) => d.x!).attr('cy', (d) => d.y!)

      labels.attr('x', (d) => d.x!).attr('y', (d) => d.y!)
    })

    simulationRef.current = simulation as any

    return () => {
      simulation.stop()
    }
  }, [nodes, links])

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div
        style={{
          padding: '16px',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border-color)'
        }}
      >
        <Text style={{ marginRight: '8px' }}>
          {t('graph.group_by', { defaultValue: '分组维度:' })}{' '}
        </Text>
        <Select
          value={groupBy}
          onChange={(val) => setGroupBy(val as GroupByOption)}
          style={{ width: 150 }}
          options={[
            { value: 'folder', label: t('graph.opt_folder', { defaultValue: '文件夹' }) },
            { value: 'title', label: t('graph.opt_title', { defaultValue: '名称' }) },
            { value: 'username', label: t('graph.opt_username', { defaultValue: '用户名' }) },
            { value: 'email', label: t('graph.opt_email', { defaultValue: '邮箱' }) },
            { value: 'date', label: t('graph.opt_date', { defaultValue: '创建日期' }) }
          ]}
        />
      </div>
      <div
        ref={containerRef}
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          background: 'var(--bg-primary)'
        }}
      >
        <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />

        {hoverDetail && (
          <div
            style={{
              position: 'absolute',
              top: 16,
              left: 16,
              background: 'var(--bg-elevated)',
              padding: '12px',
              borderRadius: '8px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              border: '1px solid var(--border-color)',
              pointerEvents: 'none',
              zIndex: 10
            }}
          >
            <Typography.Title level={5} style={{ margin: '0 0 8px 0' }}>
              {hoverDetail.title}
            </Typography.Title>
            {hoverDetail.type === 'Entry' && (
              <>
                {hoverDetail.username && (
                  <div>
                    <Text type="secondary">用户名:</Text> <Text>{hoverDetail.username}</Text>
                  </div>
                )}
                {hoverDetail.email && (
                  <div>
                    <Text type="secondary">邮箱:</Text> <Text>{hoverDetail.email}</Text>
                  </div>
                )}
              </>
            )}
            {hoverDetail.type === 'Group' && (
              <div>
                <Text type="secondary">聚合节点</Text>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
