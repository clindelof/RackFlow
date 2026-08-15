import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthorizedClient, AuthorizedProject, RackflowLayoutSummary } from '../../../models/auth.models';

@Component({
  selector: 'app-header-controls',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './header-controls.component.html',
  styleUrl: './header-controls.component.scss'
})
export class HeaderControlsComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) selectedScopeId: string | null = null;
  @Input({ required: true }) selectedProjectId: string | null = null;
  @Input({ required: true }) scopes: AuthorizedClient[] = [];
  @Input({ required: true }) projects: AuthorizedProject[] = [];
  @Input({ required: true }) isLoadingScopes = false;
  @Input({ required: true }) isLoadingProjects = false;
  @Input({ required: true }) isSavingDesign = false;
  @Input({ required: true }) permissionLoadError: string | null = null;
  @Input({ required: true }) currentLayout: RackflowLayoutSummary | null = null;
  @Input() showTemplateManagerButton = false;
  @Input() isTemplateManagerOpen = false;

  @Output() scopeChange = new EventEmitter<string | null>();
  @Output() projectChange = new EventEmitter<string | null>();
  @Output() saveDesign = new EventEmitter<void>();
  @Output() toggleTemplateManager = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();

  trackByScopeSelectionKey(_index: number, scope: AuthorizedClient): string {
    return scope.selectionKey;
  }

  trackByProjectId(_index: number, project: AuthorizedProject): string {
    return project.id;
  }

  get layoutVersionLabel(): string {
    const versionNumber = this.currentLayout?.active_version_number;
    return versionNumber ? `v${versionNumber}` : 'Unsaved';
  }
}
