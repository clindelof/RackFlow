import { Injectable } from '@angular/core';
import { NetworkMapData } from '../models/network.models';

@Injectable({ providedIn: 'root' })
export class TopologyPrintService {
  printNetworkTopology(topology: NetworkMapData): { ok: true } | { ok: false; reason: 'popup_blocked' | 'window_unavailable' } {
    if (typeof window === 'undefined') {
      return { ok: false, reason: 'window_unavailable' };
    }

    const popup = window.open('', '_blank', 'width=980,height=760');
    if (!popup) {
      return { ok: false, reason: 'popup_blocked' };
    }

    const trunksHtml =
      topology.trunks.length > 0
        ? topology.trunks.map((trunk) => `<div class="tree-node trunk-node">${this.escapeHtml(trunk)}</div>`).join('')
        : '<p class="empty-note">No trunk devices defined.</p>';

    const branchesHtml =
      topology.branches.length > 0
        ? topology.branches
            .map((branch) => {
              const members =
                branch.memberLabels.length > 0
                  ? branch.memberLabels.map((member) => `<span class="leaf">${this.escapeHtml(member)}</span>`).join('')
                  : '<span class="leaf empty">No members</span>';
              return `
                <article class="branch-card">
                  <div class="branch-head">
                    <h3>${this.escapeHtml(branch.branchName)}</h3>
                    <span class="pill">${this.escapeHtml(`VLAN ${branch.vlanId}`)}</span>
                  </div>
                  ${branch.branchContext ? `<p class="branch-meta">${this.escapeHtml(branch.branchContext)}</p>` : ''}
                  <p class="branch-meta">${this.escapeHtml(branch.branchKind === 'poe' ? 'PoE branch' : 'Access branch')}</p>
                  ${branch.crossesRooms ? `<p class="branch-meta">${this.escapeHtml(`Cross-room route: ${branch.roomRoute}`)}</p>` : ''}
                  <p class="branch-meta">${this.escapeHtml(branch.vlanName)}</p>
                  <p class="branch-meta">${this.escapeHtml(branch.trunkPath)}</p>
                  <div class="branch-link"></div>
                  <div class="leaf-grid">${members}</div>
                </article>
              `;
            })
            .join('')
        : '<p class="empty-note">No access/PoE branches defined.</p>';

    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>RackFlow - Network Topology Printout</title>
    <style>
      @page { size: letter landscape; margin: 0.35in; }
      html, body { margin: 0; padding: 0; }
      body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; background: #ffffff; }
      .page { box-sizing: border-box; width: 100%; min-height: 100%; padding: 0.08in 0.1in; }
      h1 { margin: 0; font-size: 22px; line-height: 1.1; }
      .meta { color: #475569; margin: 2px 0 10px; font-size: 11px; }
      .tree { border: 1px solid #dbe4ef; border-radius: 10px; padding: 10px; }
      .level { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
      .tree-node { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 11px; font-weight: 700; padding: 4px 8px; }
      .core-node { background: #eff6ff; border-color: #93c5fd; color: #1e3a8a; }
      .connector { width: 0; height: 12px; margin: 4px auto; border-left: 2px solid #94a3b8; }
      .branch-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
      .branch-card { border: 1px solid #dbe4ef; border-radius: 8px; padding: 6px; min-width: 0; }
      .branch-head { display: flex; align-items: center; gap: 5px; }
      .branch-head h3 { margin: 0; font-size: 11px; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .pill { border: 1px solid #93c5fd; border-radius: 999px; color: #1e3a8a; font-size: 9px; padding: 0 6px; white-space: nowrap; }
      .branch-meta { margin: 2px 0 0; font-size: 9.5px; color: #475569; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .branch-link { width: 0; height: 8px; margin: 4px 0 4px 6px; border-left: 1px solid #cbd5e1; }
      .leaf-grid { display: grid; grid-template-columns: 1fr; gap: 3px; }
      .leaf { display: inline-block; border: 1px solid #e2e8f0; border-radius: 7px; background: #f8fafc; font-size: 9px; padding: 2px 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .leaf.empty { color: #64748b; font-style: italic; }
      .empty-note { margin: 0; font-size: 11px; color: #475569; text-align: center; }
      @media print { .page { padding: 0; } }
    </style>
  </head>
  <body>
    <main class="page">
      <h1>Network Topology Tree</h1>
      <p class="meta">Generated: ${this.escapeHtml(new Date().toLocaleString())}</p>
      <section class="tree">
        <div class="level">
          <div class="tree-node core-node">Network Core</div>
        </div>
        <div class="connector"></div>
        <div class="level">${trunksHtml}</div>
        <div class="connector"></div>
        <div class="branch-grid">${branchesHtml}</div>
      </section>
    </main>
  </body>
</html>`;

    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    popup.focus();
    setTimeout(() => popup.print(), 120);

    return { ok: true };
  }

  private escapeHtml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }
}
