class PlanVisualizer {
    constructor(containerId) {
        this.container = d3.select(`#${containerId}`);
        this.width = this.container.node()?.getBoundingClientRect().width || 800;
        this.height = 800;
        this.svg = null;
        this.root = null;
        this.zoom = null;
        this.heatmapMode = false;
        
        this.colors = {
            'Seq Scan': '#ff6b6b',
            'Index Scan': '#4ecdc4',
            'Index Only Scan': '#45b7d1',
            'Bitmap Heap Scan': '#96ceb4',
            'Bitmap Index Scan': '#88d8b0',
            'Nested Loop': '#feca57',
            'Hash Join': '#ff9ff3',
            'Merge Join': '#54a0ff',
            'Hash': '#00d2d3',
            'Sort': '#5f27cd',
            'Aggregate': '#ff9f43',
            'Limit': '#10ac84',
            'Subquery Scan': '#ff6b9d',
            'Function Scan': '#c44569',
            'Values Scan': '#f8b500',
            'CTE Scan': '#8e44ad',
            'WorkTable Scan': '#2ecc71',
            'Foreign Scan': '#3498db',
            'Custom Scan': '#95a5a6'
        };
        
        this.accuracyColors = {
            good: '#28a745',
            warning: '#ffc107',
            bad: '#dc3545'
        };
        
        this.init();
    }

    init() {
        this.container.selectAll("*").remove();
        
        this.svg = this.container.append('svg')
            .attr('width', this.width)
            .attr('height', this.height);

        this.zoom = d3.zoom()
            .scaleExtent([0.1, 4])
            .on('zoom', (e) => {
                this.svg.select('g.main').attr('transform', e.transform);
            });

        this.svg.call(this.zoom);
        this.svg.append('g').attr('class', 'main');
        
        this.tooltip = d3.select('body').append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0);
    }

    render(data) {
        if (!data) {
            console.error("No data provided to render");
            return;
        }
        
        this.root = d3.hierarchy(data, d => d.children || []);
        this.svg.select('g.main').selectAll('*').remove();
        this.renderTree();
    }

    renderTree() {
        const treeLayout = d3.tree()
            .size([this.height - 100, this.width - 300])
            .separation((a, b) => (a.parent == b.parent ? 1 : 2) / a.depth);

        treeLayout(this.root);

        const g = this.svg.select('g.main')
            .attr('transform', 'translate(150,50)');

        g.selectAll('.link')
            .data(this.root.links())
            .enter()
            .append('path')
            .attr('class', 'link')
            .attr('d', d3.linkHorizontal()
                .x(d => d.y)
                .y(d => d.x))
            .style('stroke', d => this.heatmapMode ? this.getHeatmapColor(d.target) : '#999')
            .style('stroke-width', d => {
                const duration = d.target.data?.metrics?.duration || 1;
                return Math.max(1, Math.log(duration + 1));
            });

        const nodes = g.selectAll('.node')
            .data(this.root.descendants())
            .enter()
            .append('g')
            .attr('class', 'node')
            .attr('transform', d => `translate(${d.y},${d.x})`)
            .on('click', (e, d) => this.showDetails(d))
            .on('mouseover', (e, d) => this.showTooltip(e, d))
            .on('mouseout', () => this.hideTooltip());

        nodes.append('circle')
            .attr('r', d => {
                const rows = d.data?.details?.rows?.planned || 1;
                return Math.min(25, 8 + Math.log(rows + 1));
            })
            .attr('class', 'accuracy-ring')
            .style('fill', 'none')
            .style('stroke', d => this.getAccuracyColor(d))
            .style('stroke-width', 3)
            .style('stroke-opacity', 0.8);

        nodes.append('circle')
            .attr('r', d => {
                const rows = d.data?.details?.rows?.planned || 1;
                return Math.min(20, 5 + Math.log(rows + 1));
            })
            .style('fill', d => this.colors[d.data?.name] || '#999')
            .style('stroke', d => d.data?.metrics?.isSlow ? '#ff0000' : '#fff')
            .style('stroke-width', d => d.data?.metrics?.isSlow ? 2 : 1);

        nodes.append('text')
            .attr('dy', '0.35em')
            .attr('text-anchor', 'middle')
            .style('fill', 'white')
            .style('font-size', '10px')
            .style('font-weight', 'bold')
            .style('pointer-events', 'none')
            .text(d => this.getNodeIcon(d.data?.name));

        nodes.append('text')
            .attr('dy', '-0.5em')
            .attr('x', d => d.children ? -12 : 12)
            .style('text-anchor', d => d.children ? 'end' : 'start')
            .style('font-size', '12px')
            .style('font-weight', '600')
            .text(d => this.getNodeLabel(d.data));

        nodes.append('text')
            .attr('dy', '1.2em')
            .attr('x', d => d.children ? -12 : 12)
            .style('text-anchor', d => d.children ? 'end' : 'start')
            .style('font-size', '10px')
            .style('fill', '#666')
            .text(d => this.getMetricsLabel(d.data));

        nodes.filter(d => this.isIOIntensive(d))
            .append('circle')
            .attr('cx', d => d.children ? -25 : 25)
            .attr('r', 4)
            .style('fill', '#e74c3c')
            .style('stroke', '#fff')
            .style('stroke-width', 1);

        const slowNodes = nodes.filter(d => d.data?.metrics?.isSlow);
        
        slowNodes.append('rect')
            .attr('x', -25)
            .attr('y', -35)
            .attr('width', 50)
            .attr('height', 16)
            .attr('rx', 8)
            .style('fill', '#e74c3c');

        slowNodes.append('text')
            .attr('dy', -24)
            .attr('text-anchor', 'middle')
            .style('fill', 'white')
            .style('font-size', '9px')
            .style('font-weight', 'bold')
            .text(d => {
                const time = d.data?.details?.time?.total || d.data?.metrics?.duration || 0;
                return time > 1000 ? `${(time/1000).toFixed(1)}s` : `${Math.round(time)}ms`;
            });
    }

    getAccuracyColor(d) {
        const accuracy = d.data?.metrics?.rowAccuracy || 1;
        if (accuracy >= 0.5 && accuracy <= 2) return this.accuracyColors.good;
        if (accuracy >= 0.1 && accuracy <= 10) return this.accuracyColors.warning;
        return this.accuracyColors.bad;
    }

    getNodeIcon(nodeType) {
        const icons = {
            'Seq Scan': 'S',
            'Index Scan': 'I',
            'Index Only Scan': 'IO',
            'Bitmap Heap Scan': 'B',
            'Hash Join': 'H',
            'Nested Loop': 'NL',
            'Merge Join': 'M',
            'Hash': '#',
            'Sort': '↕',
            'Aggregate': '∑',
            'Limit': 'L'
        };
        return icons[nodeType] || nodeType?.charAt(0) || '?';
    }

    getNodeLabel(data) {
        if (!data) return 'Unknown';
        
        let label = data.name || 'Unknown';
        
        if (data.details?.relation) {
            label = `${data.details.relation}`;
        }
        
        if (data.details?.joinType && data.name?.includes('Join')) {
            label += ` [${data.details.joinType}]`;
        }
        
        return label;
    }

    getMetricsLabel(data) {
        if (!data?.details) return '';
        
        const parts = [];
        
        const planned = data.details.rows?.planned;
        const actual = data.details.rows?.actual;
        
        if (actual !== null && actual !== undefined) {
            const accuracy = data.metrics?.rowAccuracy || 1;
            const symbol = accuracy >= 0.5 && accuracy <= 2 ? '✓' : 
                          accuracy >= 0.1 && accuracy <= 10 ? '~' : '✗';
            parts.push(`${symbol} ${this.formatNumber(actual)} rows`);
        } else if (planned) {
            parts.push(`≈ ${this.formatNumber(planned)} rows`);
        }
        
        const time = data.details.time?.total;
        if (time !== null && time !== undefined) {
            parts.push(`${time.toFixed(1)}ms`);
        }
        
        const buffers = data.details.buffers;
        if (buffers && (buffers.sharedRead > 100 || buffers.tempRead > 0)) {
            parts.push('🐢 I/O');
        }
        
        return parts.join(' | ');
    }

    isIOIntensive(d) {
        const buffers = d.data?.details?.buffers;
        if (!buffers) return false;
        return buffers.sharedRead > 1000 || buffers.tempRead > 0 || buffers.tempWritten > 0;
    }

    getHeatmapColor(d) {
        const duration = d.data?.metrics?.duration || 0;
        const maxDuration = this.getMaxDuration(this.root);
        const ratio = maxDuration > 0 ? Math.min(duration / maxDuration, 1) : 0;
        return d3.interpolateReds(ratio * 0.8 + 0.2);
    }

    getMaxDuration(node) {
        if (!node) return 0;
        let max = node.data?.metrics?.duration || 0;
        if (node.children) {
            for (let child of node.children) {
                max = Math.max(max, this.getMaxDuration(child));
            }
        }
        return max;
    }

    showTooltip(event, d) {
        const data = d.data;
        if (!data) return;
        
        this.tooltip.transition().duration(200).style('opacity', 1);
        
        const details = data.details;
        const metrics = data.metrics;
        
        let html = `
            <div class="tooltip-header" style="background: ${this.colors[data.name] || '#999'}; color: white; padding: 4px 8px; border-radius: 4px 4px 0 0;">
                <strong>${data.name}</strong>
                ${details.joinType ? `<span style="opacity: 0.9; font-size: 0.9em;"> (${details.joinType})</span>` : ''}
            </div>
            <div style="padding: 8px;">
        `;
        
        if (details.relation) {
            html += `<div><strong>${details.schema || 'public'}.${details.relation}</strong></div>`;
        }
        
        if (details.rows) {
            const accuracy = metrics?.rowAccuracy || 1;
            const accuracyColor = accuracy >= 0.5 && accuracy <= 2 ? '#28a745' : 
                                 accuracy >= 0.1 && accuracy <= 10 ? '#ffc107' : '#dc3545';
            
            html += `<div style="margin-top: 4px;">`;
            html += `<span style="color: ${accuracyColor}; font-weight: bold;">`;
            html += accuracy >= 0.5 && accuracy <= 2 ? '✓' : accuracy >= 0.1 && accuracy <= 10 ? '~' : '✗';
            html += `</span> `;
            
            if (details.rows.actual !== null && details.rows.actual !== undefined) {
                html += `<strong>${this.formatNumber(details.rows.actual)}</strong> actual`;
                html += ` <span style="color: #666; font-size: 0.9em;">(planned: ${this.formatNumber(details.rows.planned)})</span>`;
            } else {
                html += `≈ ${this.formatNumber(details.rows.planned)} estimated`;
            }
            html += `</div>`;
        }
        
        if (details.time?.total !== null && details.time?.total !== undefined) {
            const timePerRow = details.rows?.actual > 0 
                ? (details.time.total / details.rows.actual).toFixed(3) 
                : 0;
            html += `<div style="margin-top: 4px;">⏱ <strong>${details.time.total.toFixed(2)}ms</strong>`;
            html += ` <span style="color: #666; font-size: 0.9em;">(${timePerRow}ms/row)</span></div>`;
        }
        
        if (details.buffers && (details.buffers.sharedHit > 0 || details.buffers.sharedRead > 0)) {
            const total = details.buffers.sharedHit + details.buffers.sharedRead;
            const hitRatio = total > 0 ? (details.buffers.sharedHit / total * 100).toFixed(1) : 0;
            const color = hitRatio > 95 ? '#28a745' : hitRatio > 80 ? '#ffc107' : '#dc3545';
            
            html += `<div style="margin-top: 4px; border-top: 1px solid #eee; padding-top: 4px;">`;
            html += `<strong>I/O:</strong> ${details.buffers.sharedRead} read, ${details.buffers.sharedHit} hit`;
            html += `<br/><span style="color: ${color};">Cache hit: ${hitRatio}%</span>`;
            
            if (details.buffers.tempRead > 0 || details.buffers.tempWritten > 0) {
                html += `<br/><span style="color: #e74c3c; font-weight: bold;">⚠ Temp I/O: ${details.buffers.tempRead + details.buffers.tempWritten} blocks</span>`;
            }
            html += `</div>`;
        }
        
        if (details.hashInfo) {
            html += `<div style="margin-top: 4px; font-size: 0.9em; color: #666;">`;
            html += `Hash: ${details.hashInfo.buckets} buckets, ${details.hashInfo.peakMemory}KB`;
            if (details.hashInfo.batches > 1) {
                html += ` <span style="color: #e74c3c;">(${details.hashInfo.batches} batches!)</span>`;
            }
            html += `</div>`;
        }
        
        if (details.condition) {
            html += `<div style="margin-top: 4px; font-size: 0.85em; color: #666; max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">`;
            html += `<code>${this.truncate(details.condition, 60)}</code>`;
            html += `</div>`;
        }
        
        html += `</div>`;
        
        this.tooltip.html(html)
            .style('left', (event.pageX + 15) + 'px')
            .style('top', (event.pageY - 10) + 'px')
            .style('max-width', '350px')
            .style('background', 'white')
            .style('border', '1px solid #ddd')
            .style('border-radius', '4px')
            .style('box-shadow', '0 2px 8px rgba(0,0,0,0.15)');
    }

    showDetails(d) {
        const data = d.data;
        if (!data?.details) return;
        
        const details = data.details;
        const panel = d3.select('#node-details');
        
        let html = `
            <div class="node-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h5 style="margin: 0;">${data.name}</h5>
                <span class="badge" style="background: ${this.colors[data.name] || '#999'}; color: white; padding: 4px 8px; border-radius: 4px;">
                    ${this.getNodeIcon(data.name)}
                </span>
            </div>
        `;
        
        html += `<div class="info-section" style="background: #f8f9fa; padding: 12px; border-radius: 6px; margin-bottom: 12px;">`;
        
        if (details.relation) {
            html += `<div style="font-size: 1.1em; margin-bottom: 8px;">`;
            html += `<strong>${details.schema || 'public'}.${details.relation}</strong>`;
            if (details.alias && details.alias !== details.relation) {
                html += ` <span style="color: #666;">as ${details.alias}</span>`;
            }
            html += `</div>`;
        }
        
        if (details.joinType) {
            html += `<div style="margin-bottom: 8px;"><span class="badge bg-info">${details.joinType} JOIN</span></div>`;
        }
        
        html += `</div>`;
        
        html += `<div class="metrics-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px;">`;
        
        html += `<div class="metric-box" style="background: #fff; border: 1px solid #dee2e6; padding: 8px; border-radius: 4px;">`;
        html += `<div style="font-size: 0.85em; color: #666;">Rows</div>`;
        if (details.rows.actual !== null) {
            const accuracy = data.metrics?.rowAccuracy || 1;
            const color = accuracy >= 0.5 && accuracy <= 2 ? '#28a745' : 
                         accuracy >= 0.1 && accuracy <= 10 ? '#ffc107' : '#dc3545';
            html += `<div style="font-size: 1.2em; font-weight: bold; color: ${color};">`;
            html += `${this.formatNumber(details.rows.actual)}`;
            html += `</div>`;
            html += `<div style="font-size: 0.8em; color: #666;">planned: ${this.formatNumber(details.rows.planned)}</div>`;
        } else {
            html += `<div style="font-size: 1.2em; font-weight: bold;">≈ ${this.formatNumber(details.rows.planned)}</div>`;
        }
        html += `</div>`;
        
        html += `<div class="metric-box" style="background: #fff; border: 1px solid #dee2e6; padding: 8px; border-radius: 4px;">`;
        html += `<div style="font-size: 0.85em; color: #666;">Time</div>`;
        if (details.time?.total !== null) {
            const time = details.time.total;
            const color = time > 100 ? '#dc3545' : time > 10 ? '#ffc107' : '#28a745';
            html += `<div style="font-size: 1.2em; font-weight: bold; color: ${color};">${time.toFixed(2)}ms</div>`;
            if (details.rows.actual > 0) {
                html += `<div style="font-size: 0.8em; color: #666;">${(time/details.rows.actual).toFixed(3)}ms/row</div>`;
            }
        } else {
            html += `<div style="font-size: 1.2em; font-weight: bold; color: #666;">${details.cost?.total?.toFixed(2)} cost</div>`;
        }
        html += `</div>`;
        
        html += `<div class="metric-box" style="background: #fff; border: 1px solid #dee2e6; padding: 8px; border-radius: 4px;">`;
        html += `<div style="font-size: 0.85em; color: #666;">Cost</div>`;
        html += `<div style="font-size: 1.1em; font-weight: bold;">${details.cost?.total?.toFixed(2)}</div>`;
        html += `<div style="font-size: 0.8em; color: #666;">startup: ${details.cost?.startup?.toFixed(2)}</div>`;
        html += `</div>`;
        
        html += `<div class="metric-box" style="background: #fff; border: 1px solid #dee2e6; padding: 8px; border-radius: 4px;">`;
        html += `<div style="font-size: 0.85em; color: #666;">Width</div>`;
        html += `<div style="font-size: 1.1em; font-weight: bold;">${details.width} bytes</div>`;
        if (details.loops > 1) {
            html += `<div style="font-size: 0.8em; color: #dc3545;">${details.loops} loops!</div>`;
        }
        html += `</div>`;
        
        html += `</div>`;
        
        if (details.buffers && (details.buffers.sharedHit > 0 || details.buffers.sharedRead > 0)) {
            html += `<div class="io-section" style="background: #fff3cd; border: 1px solid #ffc107; padding: 12px; border-radius: 6px; margin-bottom: 12px;">`;
            html += `<h6 style="margin: 0 0 8px 0; color: #856404;">📊 I/O Statistics</h6>`;
            
            const total = details.buffers.sharedHit + details.buffers.sharedRead;
            const hitRatio = total > 0 ? (details.buffers.sharedHit / total * 100).toFixed(1) : 0;
            
            html += `<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; text-align: center;">`;
            html += `<div><div style="font-size: 1.3em; font-weight: bold; color: #28a745;">${details.buffers.sharedHit}</div><div style="font-size: 0.8em; color: #666;">Hit</div></div>`;
            html += `<div><div style="font-size: 1.3em; font-weight: bold; color: ${details.buffers.sharedRead > 100 ? '#dc3545' : '#666'};">${details.buffers.sharedRead}</div><div style="font-size: 0.8em; color: #666;">Read</div></div>`;
            html += `<div><div style="font-size: 1.3em; font-weight: bold; color: ${hitRatio > 95 ? '#28a745' : hitRatio > 80 ? '#ffc107' : '#dc3545'};">${hitRatio}%</div><div style="font-size: 0.8em; color: #666;">Cache</div></div>`;
            html += `</div>`;
            
            if (details.buffers.tempRead > 0 || details.buffers.tempWritten > 0) {
                html += `<div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #ffc107; color: #dc3545; font-weight: bold;">`;
                html += `⚠ Temp I/O: ${details.buffers.tempRead} read, ${details.buffers.tempWritten} written`;
                html += `</div>`;
            }
            html += `</div>`;
        }
        
        if (details.hashInfo) {
            html += `<div class="hash-section" style="background: #e3f2fd; border: 1px solid #2196f3; padding: 12px; border-radius: 6px; margin-bottom: 12px;">`;
            html += `<h6 style="margin: 0 0 8px 0; color: #0d47a1;"># Hash Build Info</h6>`;
            html += `<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">`;
            html += `<div><strong>Buckets:</strong> ${details.hashInfo.buckets}</div>`;
            html += `<div><strong>Batches:</strong> <span style="color: ${details.hashInfo.batches > 1 ? '#dc3545' : 'inherit'};">${details.hashInfo.batches}</span></div>`;
            html += `<div><strong>Memory:</strong> ${details.hashInfo.peakMemory}KB</div>`;
            html += `</div>`;
            if (details.hashInfo.batches > 1) {
                html += `<div style="margin-top: 8px; color: #dc3545; font-size: 0.9em;">⚠ Hash spill to disk! Увеличьте work_mem</div>`;
            }
            html += `</div>`;
        }
        
        if (details.condition || details.hashCond) {
            html += `<div class="conditions-section" style="margin-bottom: 12px;">`;
            html += `<h6 style="margin: 0 0 8px 0;">Conditions</h6>`;
            
            if (details.hashCond) {
                html += `<div style="background: #f8f9fa; padding: 8px; border-radius: 4px; margin-bottom: 8px; font-family: monospace; font-size: 0.9em;">`;
                html += `<div style="color: #666; font-size: 0.8em; margin-bottom: 4px;">Hash Condition:</div>`;
                html += `<code>${details.hashCond}</code>`;
                html += `</div>`;
            }
            
            if (details.condition) {
                html += `<div style="background: #f8f9fa; padding: 8px; border-radius: 4px; font-family: monospace; font-size: 0.9em;">`;
                html += `<div style="color: #666; font-size: 0.8em; margin-bottom: 4px;">Filter:</div>`;
                html += `<code>${details.condition}</code>`;
                html += `</div>`;
            }
            html += `</div>`;
        }
        
        if (details.outputColumns && details.outputColumns.length > 0) {
            html += `<details style="margin-bottom: 12px;">`;
            html += `<summary style="cursor: pointer; color: #2196f3; font-weight: 500;">Output columns (${details.outputColumns.length})</summary>`;
            html += `<div style="margin-top: 8px; max-height: 150px; overflow-y: auto; background: #f8f9fa; padding: 8px; border-radius: 4px; font-family: monospace; font-size: 0.85em;">`;
            html += details.outputColumns.map(c => `<div>${c}</div>`).join('');
            html += `</div>`;
            html += `</details>`;
        }
        
        panel.classed('d-none', false).html(html);
    }

    hideTooltip() {
        this.tooltip.transition().duration(500).style('opacity', 0);
    }

    formatNumber(num) {
        if (!num || num === 0) return '0';
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    }

    truncate(str, maxLen) {
        if (!str) return 'N/A';
        return str.length > maxLen ? str.substring(0, maxLen) + '...' : str;
    }

    zoomIn() {
        this.svg.transition().call(this.zoom.scaleBy, 1.3);
    }

    zoomOut() {
        this.svg.transition().call(this.zoom.scaleBy, 0.7);
    }

    resetZoom() {
        this.svg.transition().call(this.zoom.transform, d3.zoomIdentity);
    }

    toggleHeatmap() {
        this.heatmapMode = !this.heatmapMode;
        if (this.root) this.render(this.root.data);
    }
}

let visualizer;

document.addEventListener('DOMContentLoaded', () => {
    visualizer = new PlanVisualizer('viz-container');
    
    document.getElementById('parseBtn')?.addEventListener('click', async () => {
        const jsonInput = document.getElementById('planInput');
        if (!jsonInput) return;
        
        const json = jsonInput.value.trim();
        if (!json) {
            alert('Введите JSON план');
            return;
        }
        
        try {
            const response = await fetch('/Plan/Parse', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ json })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Unknown error');
            }
            
            const data = await response.json();
            
            if (!data.root) {
                throw new Error('Сервер вернул пустой план');
            }
            
            visualizer.render(data.root);
            updateSummary(data.summary);
            updateIssues(data.issues);
        } catch (err) {
            console.error('Error:', err);
            alert('Ошибка: ' + err.message);
        }
    });
});

function updateSummary(summary) {
    const summaryEl = document.getElementById('summary');
    if (!summaryEl || !summary) return;
    
    summaryEl.classList.remove('d-none');
    
    const planningTimeEl = document.getElementById('planningTime');
    const executionTimeEl = document.getElementById('executionTime');
    const totalCostEl = document.getElementById('totalCost');
    
    if (planningTimeEl) {
        planningTimeEl.textContent = summary.planningTime 
            ? summary.planningTime.toFixed(2) + ' ms' 
            : 'N/A';
    }
    
    if (executionTimeEl) {
        executionTimeEl.textContent = summary.executionTime 
            ? summary.executionTime.toFixed(2) + ' ms' 
            : 'N/A';
    }
    
    if (totalCostEl) {
        totalCostEl.textContent = summary.totalCost?.toFixed(2) || 'N/A';
    }
}

function updateIssues(issues) {
    const container = document.getElementById('issues');
    const list = document.getElementById('issuesList');
    
    if (!container || !list) return;
    
    if (!issues || issues.length === 0) {
        container.classList.add('d-none');
        return;
    }
    
    container.classList.remove('d-none');
    
    const severityMap = {
        'critical': 'danger',
        'warning': 'warning',
        'info': 'info'
    };
    
    list.innerHTML = issues.map(i => `
        <div class="alert alert-${severityMap[i.severity] || 'info'} alert-sm">
            <strong>${i.nodeType}</strong>: ${i.message}
            ${i.recommendation ? `<br/><small class="text-muted">${i.recommendation}</small>` : ''}
        </div>
    `).join('');
}

function zoomIn() { visualizer?.zoomIn(); }
function zoomOut() { visualizer?.zoomOut(); }
function resetZoom() { visualizer?.resetZoom(); }
function toggleHeatmap() { visualizer?.toggleHeatmap(); }