import {
  ChangeDetectionStrategy,
  Component,
  SecurityContext,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { ADO_FOREST_CONFIG } from '@config/ado.config';
import {
  AdoWorkItem,
  HealthFlag,
  ProgressRollup,
  ResolvedLink,
} from '@models/work-item.model';
import { AppConfigService } from '@services/app-config.service';

const HEALTH_LABELS: Record<HealthFlag, string> = {
  'missing-ac': 'Missing AC',
  orphan: 'Orphan',
  blocked: 'Blocked',
  'skipped-tier': 'Skipped Tier',
  'no-children': 'No Children',
};

const HTML_TAG_PATTERN = /<[a-z][\s\S]*>/i;

@Component({
  selector: 'app-inspector-drawer',
  imports: [],
  templateUrl: './inspector-drawer.component.html',
  styleUrl: './inspector-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InspectorDrawerComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly appConfigService = inject(AppConfigService);

  readonly item = input<AdoWorkItem | null>(null);
  readonly links = input<ResolvedLink[]>([]);
  readonly healthFlags = input<HealthFlag[]>([]);
  readonly progress = input<ProgressRollup | null>(null);
  readonly stakeholderMode = input<boolean>(false);
  readonly adoOrgUrl = input<string | null>(null);

  readonly closeDrawer = output<void>();
  readonly selectItemId = output<number>();

  readonly adoItemUrl = computed<string | null>(() => {
    const current = this.item();
    const orgUrl = this.adoOrgUrl() ?? this.appConfigService.config().orgUrl ?? ADO_FOREST_CONFIG.orgUrl;
    if (!current || !orgUrl) {
      return null;
    }
    const base = orgUrl.replace(/\/+$/, '');
    const project = encodeURIComponent(current.teamProject);
    return `${base}/${project}/_workitems/edit/${current.id}`;
  });

  readonly incomingLinks = computed<ResolvedLink[]>(() =>
    this.links().filter((l) => l.direction === 'incoming')
  );

  readonly outgoingLinks = computed<ResolvedLink[]>(() =>
    this.links().filter((l) => l.direction === 'outgoing')
  );

  readonly showAdoWorkItemType = computed<boolean>(() => {
    const current = this.item();
    return Boolean(
      current?.adoWorkItemType && current.adoWorkItemType !== current.type
    );
  });

  readonly safeDescription = computed<string>(() =>
    this.formatRichText(this.item()?.description)
  );

  readonly safeAcceptanceCriteria = computed<string>(() =>
    this.formatRichText(this.item()?.acceptanceCriteria)
  );

  getStateClass(state: string): string {
    return 'state-' + state.toLowerCase().replace(/\s+/g, '-');
  }

  getTypeClass(type: string): string {
    return 'type-' + type.toLowerCase();
  }

  getHealthLabel(flag: HealthFlag): string {
    return HEALTH_LABELS[flag];
  }

  onClose(): void {
    this.closeDrawer.emit();
  }

  onNavigateToItem(id: number): void {
    this.selectItemId.emit(id);
  }

  private formatRichText(raw?: string): string {
    if (!raw || !raw.trim()) {
      return '';
    }
    if (HTML_TAG_PATTERN.test(raw)) {
      return this.sanitizer.sanitize(SecurityContext.HTML, raw) ?? '';
    }
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\r?\n/g, '<br>');
  }
}
