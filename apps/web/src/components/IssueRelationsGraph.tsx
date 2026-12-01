import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import { Issue } from '../types';

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  identifier: string;
  title: string;
  status: string;
  priority: number;
  isRoot?: boolean;
  inCriticalPath?: boolean;
  x?: number;
  y?: number;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  type: 'blocks' | 'blocked_by' | 'relates_to' | 'duplicates';
}

interface IssueRelationsGraphProps {
  issue: Issue;
  relatedIssues: Issue[];
  relations: Array<{
    id: string;
    type: 'blocks' | 'blocked_by' | 'relates_to' | 'duplicates';
    sourceIssueId: string;
    targetIssueId: string;
  }>;
  onIssueClick?: (issueId: string) => void;
  onExportSVG?: () => void;
  onExportPNG?: () => void;
}

export function IssueRelationsGraph({
  issue,
  relatedIssues,
  relations,
  onIssueClick,
  onExportSVG,
  onExportPNG,
}: IssueRelationsGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(issue.id);
  const [showLabels, setShowLabels] = useState(true);
  const [layoutType, setLayoutType] = useState<'force' | 'tree' | 'radial'>('force');
  const [criticalPath, setCriticalPath] = useState<Set<string>>(new Set());

  const calculateCriticalPath = useCallback(() => {
    const path = new Set<string>();
    const visited = new Set<string>();
    const inPath = new Set<string>();

    function dfs(nodeId: string): number {
      if (visited.has(nodeId)) return 0;
      visited.add(nodeId);
      inPath.add(nodeId);

      let maxDepth = 0;
      const outgoingLinks = relations.filter(
        r => r.sourceIssueId === nodeId && r.type === 'blocks'
      );

      for (const link of outgoingLinks) {
        if (!inPath.has(link.targetIssueId)) {
          const depth = dfs(link.targetIssueId);
          if (depth > maxDepth) {
            maxDepth = depth;
          }
        }
      }

      inPath.delete(nodeId);
      if (maxDepth > 0 || outgoingLinks.length > 0) {
        path.add(nodeId);
      }
      return maxDepth + 1;
    }

    dfs(issue.id);
    setCriticalPath(path);
  }, [issue.id, relations]);

  useEffect(() => {
    calculateCriticalPath();
  }, [calculateCriticalPath]);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!svgRef.current || relatedIssues.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const { width, height } = dimensions;

    const g = svg
      .append('g')
      .attr('class', 'graph-container');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    const nodes: GraphNode[] = [
      {
        id: issue.id,
        identifier: issue.identifier,
        title: issue.title,
        status: issue.status?.name || 'Unknown',
        priority: issue.priority,
        isRoot: true,
        inCriticalPath: criticalPath.has(issue.id),
      },
      ...relatedIssues.map(i => ({
        id: i.id,
        identifier: i.identifier,
        title: i.title,
        status: i.status?.name || 'Unknown',
        priority: i.priority,
        inCriticalPath: criticalPath.has(i.id),
      })),
    ];

    const links: GraphLink[] = relations.map(r => ({
      source: r.sourceIssueId,
      target: r.targetIssueId,
      type: r.type,
    }));

    const defs = svg.append('defs');

    defs.append('marker')
      .attr('id', 'arrowhead-blocks')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 25)
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 8)
      .attr('markerHeight', 8)
      .append('svg:path')
      .attr('d', 'M 0,-5 L 10,0 L 0,5')
      .attr('fill', '#E95F4D');

    defs.append('marker')
      .attr('id', 'arrowhead-relates')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 25)
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .append('svg:path')
      .attr('d', 'M 0,-5 L 10,0 L 0,5')
      .attr('fill', '#5FE9A0');

    let simulation: d3.Simulation<GraphNode, GraphLink>;

    if (layoutType === 'force') {
      simulation = d3.forceSimulation<GraphNode>(nodes)
        .force('link', d3.forceLink<GraphNode, GraphLink>(links)
          .id(d => d.id)
          .distance(150)
          .strength(0.5)
        )
        .force('charge', d3.forceManyBody<GraphNode>().strength(-500))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force('collision', d3.forceCollide<GraphNode>().radius(50));
    } else if (layoutType === 'tree') {
      const root = d3.stratify<GraphNode>()
        .id(d => d.id)
        .parentId(d => {
          const parentLink = links.find(l => 
            (typeof l.target === 'string' ? l.target : l.target.id) === d.id
          );
          if (!parentLink) return null;
          return typeof parentLink.source === 'string' 
            ? parentLink.source 
            : parentLink.source.id;
        })(nodes);

      const treeLayout = d3.tree<GraphNode>()
        .size([width - 100, height - 100]);

      const treeData = treeLayout(root as any);

      nodes.forEach(node => {
        const treeNode = treeData.descendants().find(tn => tn.data.id === node.id);
        if (treeNode) {
          node.x = treeNode.x + 50;
          node.y = treeNode.y + 50;
          node.fx = node.x;
          node.fy = node.y;
        }
      });

      simulation = d3.forceSimulation<GraphNode>(nodes)
        .force('link', d3.forceLink<GraphNode, GraphLink>(links)
          .id(d => d.id)
          .distance(100)
        )
        .alphaDecay(0.1);
    } else {
      const radius = Math.min(width, height) / 3;
      const angleStep = (2 * Math.PI) / (nodes.length - 1);
      
      nodes.forEach((node, i) => {
        if (node.isRoot) {
          node.x = width / 2;
          node.y = height / 2;
        } else {
          const angle = (i - 1) * angleStep;
          node.x = width / 2 + radius * Math.cos(angle);
          node.y = height / 2 + radius * Math.sin(angle);
        }
        node.fx = node.x;
        node.fy = node.y;
      });

      simulation = d3.forceSimulation<GraphNode>(nodes)
        .force('link', d3.forceLink<GraphNode, GraphLink>(links)
          .id(d => d.id)
          .distance(150)
        )
        .alphaDecay(0.05);
    }

    const link = g.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', d => {
        if (d.type === 'blocks') return '#E95F4D';
        if (d.type === 'blocked_by') return '#FFA500';
        if (d.type === 'relates_to') return '#5FE9A0';
        return '#94A3B8';
      })
      .attr('stroke-width', d => d.type === 'blocks' ? 2 : 1)
      .attr('stroke-dasharray', d => d.type === 'relates_to' ? '5,5' : 'none')
      .attr('marker-end', d => 
        d.type === 'blocks' ? 'url(#arrowhead-blocks)' : 
        d.type === 'relates_to' ? 'url(#arrowhead-relates)' : 
        'none'
      );

    const linkLabels = g.append('g')
      .attr('class', 'link-labels')
      .selectAll('text')
      .data(links)
      .enter()
      .append('text')
      .attr('font-size', 10)
      .attr('fill', '#94A3B8')
      .attr('text-anchor', 'middle')
      .text(d => d.type.replace('_', ' '));

    const node = g.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(nodes)
      .enter()
      .append('g')
      .attr('class', 'node')
      .call(d3.drag<SVGGElement, GraphNode>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended) as any
      );

    node.append('circle')
      .attr('r', d => d.isRoot ? 30 : 20)
      .attr('fill', d => {
        if (d.isRoot) return '#E95F4D';
        if (d.inCriticalPath) return '#FFA500';
        if (d.priority >= 3) return '#EF4444';
        if (d.priority === 2) return '#F59E0B';
        return '#5FE9A0';
      })
      .attr('stroke', d => d.id === selectedNode ? '#fff' : 'none')
      .attr('stroke-width', 3)
      .style('cursor', 'pointer')
      .on('mouseover', function(event, d) {
        setHoveredNode(d.id);
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', d.isRoot ? 35 : 25);
      })
      .on('mouseout', function(event, d) {
        setHoveredNode(null);
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', d.isRoot ? 30 : 20);
      })
      .on('click', (event, d) => {
        setSelectedNode(d.id);
        if (onIssueClick) {
          onIssueClick(d.id);
        }
      });

    if (showLabels) {
      node.append('text')
        .attr('dy', -30)
        .attr('text-anchor', 'middle')
        .attr('font-size', 11)
        .attr('font-weight', d => d.isRoot ? 'bold' : 'normal')
        .attr('fill', '#F8FAFC')
        .text(d => d.identifier);

      node.append('text')
        .attr('dy', d => d.isRoot ? 50 : 40)
        .attr('text-anchor', 'middle')
        .attr('font-size', 10)
        .attr('fill', '#CBD5E1')
        .text(d => {
          const maxLength = 25;
          return d.title.length > maxLength 
            ? d.title.substring(0, maxLength) + '...' 
            : d.title;
        });
    }

    function dragstarted(event: any, d: GraphNode) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event: any, d: GraphNode) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event: any, d: GraphNode) {
      if (!event.active) simulation.alphaTarget(0);
      if (layoutType === 'force') {
        d.fx = null;
        d.fy = null;
      }
    }

    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as GraphNode).x!)
        .attr('y1', d => (d.source as GraphNode).y!)
        .attr('x2', d => (d.target as GraphNode).x!)
        .attr('y2', d => (d.target as GraphNode).y!);

      linkLabels
        .attr('x', d => ((d.source as GraphNode).x! + (d.target as GraphNode).x!) / 2)
        .attr('y', d => ((d.source as GraphNode).y! + (d.target as GraphNode).y!) / 2);

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [
    dimensions,
    issue,
    relatedIssues,
    relations,
    selectedNode,
    showLabels,
    layoutType,
    criticalPath,
    onIssueClick,
  ]);

  const handleExportSVG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `issue-graph-${issue.identifier}.svg`;
    link.click();
    URL.revokeObjectURL(url);
    if (onExportSVG) onExportSVG();
  };

  const handleExportPNG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      canvas.width = dimensions.width;
      canvas.height = dimensions.height;
      ctx.fillStyle = '#1A1F26';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);

      canvas.toBlob(blob => {
        if (!blob) return;
        const pngUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `issue-graph-${issue.identifier}.png`;
        link.click();
        URL.revokeObjectURL(pngUrl);
        if (onExportPNG) onExportPNG();
      });
    };

    img.src = url;
  };

  const circularDependencies = React.useMemo(() => {
    const cycles: string[][] = [];
    const visited = new Set<string>();
    const recursionStack = new Set<string>();
    const currentPath: string[] = [];

    function detectCycle(nodeId: string): void {
      visited.add(nodeId);
      recursionStack.add(nodeId);
      currentPath.push(nodeId);

      const outgoing = relations.filter(r => r.sourceIssueId === nodeId);
      
      for (const link of outgoing) {
        if (!visited.has(link.targetIssueId)) {
          detectCycle(link.targetIssueId);
        } else if (recursionStack.has(link.targetIssueId)) {
          const cycleStart = currentPath.indexOf(link.targetIssueId);
          if (cycleStart !== -1) {
            cycles.push([...currentPath.slice(cycleStart), link.targetIssueId]);
          }
        }
      }

      currentPath.pop();
      recursionStack.delete(nodeId);
    }

    detectCycle(issue.id);
    return cycles;
  }, [issue.id, relations]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 bg-surface border-b border-ink-700">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold text-ink-50">
            Issue Relations Graph
          </h3>
          
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-ink-300">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={e => setShowLabels(e.target.checked)}
                className="rounded"
              />
              Show Labels
            </label>
          </div>

          <select
            value={layoutType}
            onChange={e => setLayoutType(e.target.value as any)}
            className="px-3 py-1 bg-surface-light text-ink-100 rounded border border-ink-600 text-sm"
          >
            <option value="force">Force Layout</option>
            <option value="tree">Tree Layout</option>
            <option value="radial">Radial Layout</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportSVG}
            className="px-3 py-1 bg-surface-light text-ink-100 rounded hover:bg-surface-lighter transition-colors text-sm"
          >
            Export SVG
          </button>
          <button
            onClick={handleExportPNG}
            className="px-3 py-1 bg-primary text-white rounded hover:bg-primary-600 transition-colors text-sm"
          >
            Export PNG
          </button>
        </div>
      </div>

      {circularDependencies.length > 0 && (
        <div className="mx-4 mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded">
          <div className="flex items-start gap-2">
            <svg className="w-5 h-5 text-red-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="font-semibold text-red-400">
                Circular Dependencies Detected
              </p>
              <p className="text-sm text-red-300 mt-1">
                {circularDependencies.length} cycle(s) found in the dependency graph
              </p>
            </div>
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        className="flex-1 bg-ink-900 relative overflow-hidden"
      >
        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          className="w-full h-full"
        />

        {hoveredNode && (
          <div className="absolute bottom-4 left-4 bg-surface border border-ink-600 rounded p-3 shadow-lg max-w-xs">
            {(() => {
              const node = [issue, ...relatedIssues].find(i => i.id === hoveredNode);
              if (!node) return null;
              return (
                <>
                  <div className="font-semibold text-ink-50">{node.identifier}</div>
                  <div className="text-sm text-ink-200 mt-1">{node.title}</div>
                  <div className="flex items-center gap-2 mt-2 text-xs">
                    <span className="px-2 py-0.5 bg-surface-light rounded text-ink-300">
                      {node.status?.name || 'No Status'}
                    </span>
                    <span className="text-ink-400">
                      Priority: {node.priority}
                    </span>
                  </div>
                  {criticalPath.has(hoveredNode) && (
                    <div className="mt-2 text-xs text-orange-400">
                      ⚡ Critical Path
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}

        <div className="absolute top-4 right-4 bg-surface/90 border border-ink-600 rounded p-3 text-xs space-y-2">
          <div className="font-semibold text-ink-100 mb-2">Legend</div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-primary"></div>
            <span className="text-ink-300">Blocks</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-orange-500"></div>
            <span className="text-ink-300">Blocked By</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-accent" style={{ strokeDasharray: '2,2' }}></div>
            <span className="text-ink-300">Relates To</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-primary"></div>
            <span className="text-ink-300">Root Issue</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-orange-500"></div>
            <span className="text-ink-300">Critical Path</span>
          </div>
        </div>
      </div>
    </div>
  );
}
