import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as d3 from 'd3';
import { Issue, Cycle, Milestone } from '../types';
import { formatDate, addDays, differenceInDays, startOfDay, endOfDay } from '../lib/formatting';

interface GanttTask {
  id: string;
  identifier: string;
  title: string;
  startDate: Date;
  endDate: Date;
  progress: number;
  priority: number;
  assignee?: { id: string; name: string; avatar?: string };
  dependencies: string[];
  status: string;
  estimateHours?: number;
  type: 'issue' | 'milestone';
  isOverdue?: boolean;
}

interface GanttChartProps {
  issues: Issue[];
  milestones?: Milestone[];
  cycle?: Cycle;
  onTaskClick?: (task: GanttTask) => void;
  onTaskReschedule?: (taskId: string, newStartDate: Date, newEndDate: Date) => void;
  viewMode?: 'day' | 'week' | 'month';
}

export function GanttChart({
  issues,
  milestones = [],
  cycle,
  onTaskClick,
  onTaskReschedule,
  viewMode: initialViewMode = 'week',
}: GanttChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 1200, height: 600 });
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>(initialViewMode);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);
  const [hoveredTask, setHoveredTask] = useState<string | null>(null);
  const [draggedTask, setDraggedTask] = useState<{ id: string; offsetX: number } | null>(null);
  const [showDependencies, setShowDependencies] = useState(true);
  const [showMilestones, setShowMilestones] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());

  const tasks = useMemo((): GanttTask[] => {
    const issueTasks: GanttTask[] = issues
      .filter(issue => issue.startDate || issue.dueDate)
      .map(issue => {
        const start = issue.startDate ? new Date(issue.startDate) : new Date();
        const end = issue.dueDate ? new Date(issue.dueDate) : addDays(start, 7);
        const total = differenceInDays(end, start) || 1;
        const statusProgress = issue.status?.name === 'Done' ? 100 :
          issue.status?.name === 'In Progress' ? 50 : 0;
        
        return {
          id: issue.id,
          identifier: issue.identifier,
          title: issue.title,
          startDate: start,
          endDate: end,
          progress: statusProgress,
          priority: issue.priority,
          assignee: issue.assignee,
          dependencies: issue.dependsOn?.map(d => d.id) || [],
          status: issue.status?.name || 'Backlog',
          estimateHours: issue.estimate,
          type: 'issue' as const,
          isOverdue: end < currentDate && issue.status?.name !== 'Done',
        };
      });

    const milestoneTasks: GanttTask[] = showMilestones
      ? milestones.map(milestone => ({
          id: milestone.id,
          identifier: `M-${milestone.name.substring(0, 3)}`,
          title: milestone.name,
          startDate: new Date(milestone.targetDate),
          endDate: new Date(milestone.targetDate),
          progress: 100,
          priority: 4,
          dependencies: [],
          status: 'Milestone',
          type: 'milestone' as const,
        }))
      : [];

    return [...issueTasks, ...milestoneTasks];
  }, [issues, milestones, showMilestones, currentDate]);

  const { minDate, maxDate } = useMemo(() => {
    if (tasks.length === 0) {
      return {
        minDate: startOfDay(currentDate),
        maxDate: endOfDay(addDays(currentDate, 30)),
      };
    }

    const dates = tasks.flatMap(t => [t.startDate, t.endDate]);
    const min = new Date(Math.min(...dates.map(d => d.getTime())));
    const max = new Date(Math.max(...dates.map(d => d.getTime())));

    return {
      minDate: startOfDay(addDays(min, -7)),
      maxDate: endOfDay(addDays(max, 7)),
    };
  }, [tasks, currentDate]);

  const timeScale = useMemo(() => {
    return d3.scaleTime()
      .domain([minDate, maxDate])
      .range([250, dimensions.width - 50]);
  }, [minDate, maxDate, dimensions.width]);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: Math.max(600, tasks.length * 50 + 150),
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [tasks.length]);

  useEffect(() => {
    if (!svgRef.current || tasks.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const { width, height } = dimensions;
    const rowHeight = 50;
    const headerHeight = 80;

    const defs = svg.append('defs');
    
    const gradient = defs.append('linearGradient')
      .attr('id', 'progress-gradient')
      .attr('x1', '0%')
      .attr('x2', '100%');
    gradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#5FE9A0');
    gradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#5FE9A0')
      .attr('stop-opacity', 0.5);

    defs.append('marker')
      .attr('id', 'dependency-arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 5)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#94A3B8');

    const container = svg.append('g');

    const header = container.append('g')
      .attr('class', 'header')
      .attr('transform', `translate(0, 0)`);

    header.append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', width)
      .attr('height', headerHeight)
      .attr('fill', '#1A1F26');

    const timeAxis = d3.axisTop(timeScale);
    
    if (viewMode === 'day') {
      timeAxis.ticks(d3.timeDay.every(1))
        .tickFormat(d => d3.timeFormat('%b %d')(d as Date));
    } else if (viewMode === 'week') {
      timeAxis.ticks(d3.timeWeek.every(1))
        .tickFormat(d => d3.timeFormat('%b %d')(d as Date));
    } else {
      timeAxis.ticks(d3.timeMonth.every(1))
        .tickFormat(d => d3.timeFormat('%B %Y')(d as Date));
    }

    header.append('g')
      .attr('class', 'time-axis')
      .attr('transform', `translate(0, ${headerHeight - 10})`)
      .call(timeAxis)
      .selectAll('text')
      .attr('fill', '#CBD5E1')
      .attr('font-size', 11);

    header.selectAll('.domain, .tick line')
      .attr('stroke', '#475569');

    const todayLine = container.append('line')
      .attr('x1', timeScale(currentDate))
      .attr('x2', timeScale(currentDate))
      .attr('y1', headerHeight)
      .attr('y2', height)
      .attr('stroke', '#E95F4D')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '5,5')
      .attr('opacity', 0.6);

    container.append('text')
      .attr('x', timeScale(currentDate))
      .attr('y', headerHeight - 15)
      .attr('text-anchor', 'middle')
      .attr('fill', '#E95F4D')
      .attr('font-size', 10)
      .attr('font-weight', 'bold')
      .text('TODAY');

    const grid = container.append('g')
      .attr('class', 'grid');

    const gridTicks = viewMode === 'day' 
      ? d3.timeDay.range(minDate, maxDate, 1)
      : viewMode === 'week'
      ? d3.timeWeek.range(minDate, maxDate, 1)
      : d3.timeMonth.range(minDate, maxDate, 1);

    gridTicks.forEach(tick => {
      grid.append('line')
        .attr('x1', timeScale(tick))
        .attr('x2', timeScale(tick))
        .attr('y1', headerHeight)
        .attr('y2', height)
        .attr('stroke', '#2A2F36')
        .attr('stroke-width', 1);
    });

    if (cycle) {
      const cycleStart = new Date(cycle.startDate);
      const cycleEnd = new Date(cycle.endDate);
      
      container.append('rect')
        .attr('x', timeScale(cycleStart))
        .attr('y', headerHeight)
        .attr('width', timeScale(cycleEnd) - timeScale(cycleStart))
        .attr('height', height - headerHeight)
        .attr('fill', '#5FE9A0')
        .attr('opacity', 0.05)
        .attr('pointer-events', 'none');

      container.append('text')
        .attr('x', (timeScale(cycleStart) + timeScale(cycleEnd)) / 2)
        .attr('y', headerHeight + 20)
        .attr('text-anchor', 'middle')
        .attr('fill', '#5FE9A0')
        .attr('font-size', 12)
        .attr('font-weight', 'bold')
        .attr('opacity', 0.5)
        .text(cycle.name);
    }

    if (showDependencies) {
      const dependencyLines = container.append('g')
        .attr('class', 'dependencies');

      tasks.forEach(task => {
        task.dependencies.forEach(depId => {
          const depTask = tasks.find(t => t.id === depId);
          if (!depTask) return;

          const sourceIndex = tasks.indexOf(depTask);
          const targetIndex = tasks.indexOf(task);
          
          const sourceY = headerHeight + sourceIndex * rowHeight + rowHeight / 2;
          const targetY = headerHeight + targetIndex * rowHeight + rowHeight / 2;
          const sourceX = timeScale(depTask.endDate);
          const targetX = timeScale(task.startDate);

          const path = d3.path();
          path.moveTo(sourceX, sourceY);
          
          const midX = (sourceX + targetX) / 2;
          path.lineTo(midX, sourceY);
          path.lineTo(midX, targetY);
          path.lineTo(targetX, targetY);

          dependencyLines.append('path')
            .attr('d', path.toString())
            .attr('stroke', '#94A3B8')
            .attr('stroke-width', 1.5)
            .attr('fill', 'none')
            .attr('opacity', 0.4)
            .attr('marker-end', 'url(#dependency-arrow)');
        });
      });
    }

    const taskGroups = container.append('g')
      .attr('class', 'tasks')
      .selectAll('g')
      .data(tasks)
      .enter()
      .append('g')
      .attr('class', 'task')
      .attr('transform', (d, i) => `translate(0, ${headerHeight + i * rowHeight})`);

    taskGroups.append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', 250)
      .attr('height', rowHeight)
      .attr('fill', (d, i) => i % 2 === 0 ? '#1A1F26' : '#252A31')
      .attr('stroke', 'none');

    taskGroups.append('text')
      .attr('x', 10)
      .attr('y', 20)
      .attr('fill', '#F8FAFC')
      .attr('font-size', 12)
      .attr('font-weight', 'bold')
      .text(d => d.identifier);

    taskGroups.append('text')
      .attr('x', 10)
      .attr('y', 35)
      .attr('fill', '#CBD5E1')
      .attr('font-size', 11)
      .text(d => {
        const maxLen = 25;
        return d.title.length > maxLen ? d.title.substring(0, maxLen) + '...' : d.title;
      });

    const taskBars = taskGroups.append('g')
      .attr('class', 'task-bar');

    taskBars.append('rect')
      .attr('class', 'task-background')
      .attr('x', d => timeScale(d.startDate))
      .attr('y', 15)
      .attr('width', d => Math.max(5, timeScale(d.endDate) - timeScale(d.startDate)))
      .attr('height', 20)
      .attr('rx', 4)
      .attr('fill', d => {
        if (d.type === 'milestone') return '#FFA500';
        if (d.isOverdue) return '#EF4444';
        if (d.priority >= 3) return '#F59E0B';
        return '#5FE9A0';
      })
      .attr('opacity', 0.3)
      .attr('stroke', d => d.id === selectedTask ? '#fff' : 'none')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer');

    taskBars.append('rect')
      .attr('class', 'task-progress')
      .attr('x', d => timeScale(d.startDate))
      .attr('y', 15)
      .attr('width', d => {
        const totalWidth = Math.max(5, timeScale(d.endDate) - timeScale(d.startDate));
        return totalWidth * (d.progress / 100);
      })
      .attr('height', 20)
      .attr('rx', 4)
      .attr('fill', d => {
        if (d.type === 'milestone') return '#FFA500';
        if (d.isOverdue) return '#EF4444';
        if (d.priority >= 3) return '#F59E0B';
        return '#5FE9A0';
      })
      .style('cursor', 'pointer');

    if (showMilestones) {
      taskBars
        .filter(d => d.type === 'milestone')
        .append('polygon')
        .attr('points', d => {
          const x = timeScale(d.startDate);
          const y = 25;
          return `${x},${y - 10} ${x + 8},${y} ${x},${y + 10} ${x - 8},${y}`;
        })
        .attr('fill', '#FFA500')
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);
    }

    taskBars.selectAll('rect')
      .on('mouseover', function(event, d) {
        setHoveredTask(d.id);
        d3.select(this.parentNode)
          .select('.task-background')
          .transition()
          .duration(200)
          .attr('opacity', 0.5);
      })
      .on('mouseout', function(event, d) {
        setHoveredTask(null);
        d3.select(this.parentNode)
          .select('.task-background')
          .transition()
          .duration(200)
          .attr('opacity', 0.3);
      })
      .on('click', (event, d) => {
        setSelectedTask(d.id);
        if (onTaskClick) {
          onTaskClick(d);
        }
      })
      .call(
        d3.drag<SVGRectElement, GanttTask>()
          .on('start', function(event, d) {
            if (d.type === 'milestone') return;
            const rect = d3.select(this);
            setDraggedTask({
              id: d.id,
              offsetX: event.x - parseFloat(rect.attr('x')),
            });
          })
          .on('drag', function(event, d) {
            if (d.type === 'milestone' || !draggedTask) return;
            const newX = event.x - draggedTask.offsetX;
            const bar = d3.select(this.parentNode);
            bar.selectAll('rect')
              .attr('x', newX);
          })
          .on('end', function(event, d) {
            if (d.type === 'milestone' || !draggedTask) return;
            const newX = event.x - draggedTask.offsetX;
            const newStartDate = timeScale.invert(newX);
            const duration = differenceInDays(d.endDate, d.startDate);
            const newEndDate = addDays(newStartDate, duration);
            
            setDraggedTask(null);
            
            if (onTaskReschedule) {
              onTaskReschedule(d.id, newStartDate, newEndDate);
            }

            d3.select(this.parentNode)
              .selectAll('rect')
              .attr('x', timeScale(d.startDate));
          })
      );

    const hoveredTaskRow = taskGroups.append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', width)
      .attr('height', rowHeight)
      .attr('fill', 'transparent')
      .attr('pointer-events', 'all')
      .on('mouseover', function() {
        d3.select(this).attr('fill', 'rgba(255, 255, 255, 0.05)');
      })
      .on('mouseout', function() {
        d3.select(this).attr('fill', 'transparent');
      });

  }, [
    tasks,
    dimensions,
    timeScale,
    viewMode,
    minDate,
    maxDate,
    currentDate,
    selectedTask,
    showDependencies,
    showMilestones,
    cycle,
    draggedTask,
    onTaskClick,
    onTaskReschedule,
  ]);

  const handleZoomIn = () => {
    if (viewMode === 'month') setViewMode('week');
    else if (viewMode === 'week') setViewMode('day');
  };

  const handleZoomOut = () => {
    if (viewMode === 'day') setViewMode('week');
    else if (viewMode === 'week') setViewMode('month');
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const stats = useMemo(() => {
    const total = tasks.filter(t => t.type === 'issue').length;
    const completed = tasks.filter(t => t.type === 'issue' && t.status === 'Done').length;
    const overdue = tasks.filter(t => t.type === 'issue' && t.isOverdue).length;
    const inProgress = tasks.filter(t => t.type === 'issue' && t.status === 'In Progress').length;

    return { total, completed, overdue, inProgress };
  }, [tasks]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 bg-surface border-b border-ink-700">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold text-ink-50">
            Timeline View
          </h3>
          
          <div className="flex items-center gap-2 text-sm">
            <div className="px-2 py-1 bg-surface-light rounded">
              <span className="text-ink-300">Total:</span>
              <span className="ml-1 text-ink-100 font-semibold">{stats.total}</span>
            </div>
            <div className="px-2 py-1 bg-green-500/20 rounded">
              <span className="text-ink-300">Done:</span>
              <span className="ml-1 text-green-400 font-semibold">{stats.completed}</span>
            </div>
            <div className="px-2 py-1 bg-blue-500/20 rounded">
              <span className="text-ink-300">In Progress:</span>
              <span className="ml-1 text-blue-400 font-semibold">{stats.inProgress}</span>
            </div>
            <div className="px-2 py-1 bg-red-500/20 rounded">
              <span className="text-ink-300">Overdue:</span>
              <span className="ml-1 text-red-400 font-semibold">{stats.overdue}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-surface-light rounded p-1">
            <button
              onClick={() => setViewMode('day')}
              className={`px-3 py-1 rounded text-sm transition-colors ${
                viewMode === 'day' 
                  ? 'bg-primary text-white' 
                  : 'text-ink-300 hover:text-ink-100'
              }`}
            >
              Day
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-3 py-1 rounded text-sm transition-colors ${
                viewMode === 'week' 
                  ? 'bg-primary text-white' 
                  : 'text-ink-300 hover:text-ink-100'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setViewMode('month')}
              className={`px-3 py-1 rounded text-sm transition-colors ${
                viewMode === 'month' 
                  ? 'bg-primary text-white' 
                  : 'text-ink-300 hover:text-ink-100'
              }`}
            >
              Month
            </button>
          </div>

          <button
            onClick={handleToday}
            className="px-3 py-1 bg-surface-light text-ink-100 rounded hover:bg-surface-lighter transition-colors text-sm"
          >
            Today
          </button>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-ink-300">
              <input
                type="checkbox"
                checked={showDependencies}
                onChange={e => setShowDependencies(e.target.checked)}
                className="rounded"
              />
              Dependencies
            </label>
            <label className="flex items-center gap-2 text-sm text-ink-300">
              <input
                type="checkbox"
                checked={showMilestones}
                onChange={e => setShowMilestones(e.target.checked)}
                className="rounded"
              />
              Milestones
            </label>
          </div>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 bg-ink-900 overflow-auto"
      >
        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          className="w-full"
        />
      </div>

      {hoveredTask && (
        <div className="absolute bottom-4 left-4 bg-surface border border-ink-600 rounded p-3 shadow-lg max-w-sm">
          {(() => {
            const task = tasks.find(t => t.id === hoveredTask);
            if (!task) return null;
            return (
              <>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink-50">{task.identifier}</span>
                  <span className={`px-2 py-0.5 text-xs rounded ${
                    task.isOverdue ? 'bg-red-500/20 text-red-400' :
                    task.status === 'Done' ? 'bg-green-500/20 text-green-400' :
                    'bg-blue-500/20 text-blue-400'
                  }`}>
                    {task.status}
                  </span>
                </div>
                <div className="text-sm text-ink-200 mt-1">{task.title}</div>
                <div className="flex items-center gap-4 mt-2 text-xs text-ink-400">
                  <span>Start: {formatDate(task.startDate)}</span>
                  <span>End: {formatDate(task.endDate)}</span>
                </div>
                {task.estimateHours && (
                  <div className="mt-1 text-xs text-ink-400">
                    Estimate: {task.estimateHours}h
                  </div>
                )}
                {task.assignee && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-primary text-white text-xs flex items-center justify-center">
                      {task.assignee.name.charAt(0)}
                    </div>
                    <span className="text-xs text-ink-300">{task.assignee.name}</span>
                  </div>
                )}
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-ink-400 mb-1">
                    <span>Progress</span>
                    <span>{task.progress}%</span>
                  </div>
                  <div className="w-full bg-ink-700 rounded-full h-1.5">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${task.progress}%` }}
                    />
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
