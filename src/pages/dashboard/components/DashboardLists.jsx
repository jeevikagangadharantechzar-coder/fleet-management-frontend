import { motion } from 'motion/react';
import { ArrowRight, CalendarClock, FileWarning, LogIn, UserPlus, Wrench } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import { staggerContainer, tableRowEnter } from '../../../utils/motion';
import { tripStatusMeta } from '../../../utils/constants';
import { daysUntil, formatDate, humanize, placeText, timeAgo } from '../../../utils/format';
import { TripLink } from '../../../components/records/RecordViewer';

export function EmptyState({ icon: Icon, title, text }) {
  return (
    <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 px-6 py-8 text-center">
      <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-deep/70 text-faint">
        <Icon className="h-5 w-5" />
      </span>
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="max-w-xs text-xs leading-relaxed text-muted">{text}</p>
    </div>
  );
}

function StaggerList({ children, className = '' }) {
  return (
    <motion.ul variants={staggerContainer} custom={{ stagger: 0.06 }} initial="hidden" animate="show" className={className}>
      {children}
    </motion.ul>
  );
}

// ---------------------------------------------------------------- Recent trips
export function RecentTripsTable({ trips = [] }) {
  if (!trips.length) {
    return <EmptyState icon={ArrowRight} title="No trips yet" text="Trips created by dispatchers will appear here with their live status." />;
  }
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-line bg-[#0d1624] text-left text-[11px] tracking-[0.12em] text-faint uppercase">
            <th className="px-5 py-3 font-semibold">Trip</th>
            <th className="px-5 py-3 font-semibold">Route</th>
            <th className="px-5 py-3 font-semibold">Vehicle / Driver</th>
            <th className="px-5 py-3 font-semibold">Scheduled</th>
            <th className="px-5 py-3 font-semibold">Status</th>
          </tr>
        </thead>
        <motion.tbody variants={staggerContainer} custom={{ stagger: 0.05 }} initial="hidden" animate="show">
          {trips.map((t) => {
            const meta = tripStatusMeta(t.status);
            return (
              <motion.tr key={t._id} variants={tableRowEnter} className="border-b border-line/60 transition-colors last:border-0 hover:bg-white/[0.03]">
                <td className="px-5 py-3 font-medium whitespace-nowrap text-ink"><TripLink trip={t} /></td>
                <td className="px-5 py-3 text-slate-300">
                  <span className="flex max-w-[240px] items-center gap-1.5 truncate">
                    {placeText(t.pickupLocation)} <ArrowRight className="h-3 w-3 shrink-0 text-faint" /> {placeText(t.destination)}
                  </span>
                </td>
                <td className="px-5 py-3 whitespace-nowrap">
                  <p className="text-slate-300">{t.vehicle?.registrationNumber || '—'}</p>
                  <p className="text-xs text-faint">{t.driver?.fullName || 'Unassigned'}</p>
                </td>
                <td className="px-5 py-3 whitespace-nowrap text-slate-300">{formatDate(t.scheduledAt, true)}</td>
                <td className="px-5 py-3">
                  <Badge color={meta.badge} dot>
                    {meta.label}
                  </Badge>
                </td>
              </motion.tr>
            );
          })}
        </motion.tbody>
      </table>
    </div>
  );
}

// --------------------------------------------------------- Upcoming maintenance
export function UpcomingMaintenanceList({ items = [] }) {
  if (!items.length) {
    return <EmptyState icon={Wrench} title="Nothing scheduled" text="Scheduled services and repairs will be listed here as they are planned." />;
  }
  return (
    <StaggerList className="divide-y divide-line/60">
      {items.map((m) => {
        const days = daysUntil(m.scheduledDate);
        const color = days < 0 ? 'red' : days <= 7 ? 'yellow' : 'gray';
        const when = days < 0 ? `${-days}d overdue` : days === 0 ? 'Today' : `In ${days}d`;
        return (
          <motion.li key={m._id} variants={tableRowEnter} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.03]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
              <Wrench className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{m.vehicle?.registrationNumber || 'Unknown vehicle'}</p>
              <p className="truncate text-xs text-muted">
                {humanize(m.maintenanceType || 'service')} · {formatDate(m.scheduledDate)}
              </p>
            </div>
            <Badge color={color} dot>
              {when}
            </Badge>
          </motion.li>
        );
      })}
    </StaggerList>
  );
}

// -------------------------------------------------------------- Document expiry
export function DocumentAlertsList({ items = [] }) {
  if (!items.length) {
    return <EmptyState icon={FileWarning} title="No expiring documents" text="Documents expiring within 30 days, or already expired, will be flagged here." />;
  }
  return (
    <StaggerList className="divide-y divide-line/60">
      {items.map((d) => {
        const days = daysUntil(d.expiryDate);
        const expired = days < 0;
        return (
          <motion.li key={d._id} variants={tableRowEnter} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.03]">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                expired ? 'border-red-400/20 bg-red-400/10 text-red-300' : 'border-amber-400/20 bg-amber-400/10 text-amber-300'
              }`}
            >
              <FileWarning className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{humanize(d.documentType || 'document')}</p>
              <p className="truncate text-xs text-muted">
                {d.vehicle?.registrationNumber || d.driver?.fullName || d.documentNumber || '—'} · {formatDate(d.expiryDate)}
              </p>
            </div>
            <Badge color={expired ? 'red' : 'yellow'} dot>
              {expired ? 'Expired' : days === 0 ? 'Today' : `${days}d left`}
            </Badge>
          </motion.li>
        );
      })}
    </StaggerList>
  );
}

// -------------------------------------------------------------- Activity feed
const EVENT_META = {
  user_created: { icon: UserPlus, tone: 'border-sky-400/25 bg-sky-400/10 text-sky-300' },
  user_login: { icon: LogIn, tone: 'border-indigo-400/25 bg-indigo-400/10 text-indigo-300' },
};

export function ActivityTimeline({ events }) {
  if (events === null) {
    return <EmptyState icon={CalendarClock} title="Restricted" text="The system activity feed is available to administrators." />;
  }
  if (!events.length) {
    return <EmptyState icon={CalendarClock} title="No activity yet" text="User and system events will appear here." />;
  }
  return (
    <StaggerList className="relative px-5 py-4">
      <span className="absolute top-6 bottom-6 left-[37px] w-px bg-gradient-to-b from-line-strong via-line to-transparent" aria-hidden="true" />
      {events.map((e) => {
        const meta = EVENT_META[e.type] || EVENT_META.user_login;
        const Icon = meta.icon;
        return (
          <motion.li key={e.id} variants={tableRowEnter} className="relative flex gap-3 pb-4 last:pb-0">
            <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${meta.tone}`}>
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm text-slate-300">
                {e.type === 'user_created' ? (
                  <>
                    <span className="font-medium text-ink">{e.actor}</span> created user{' '}
                    <span className="font-medium text-ink">{e.subject}</span>
                    <span className="text-muted"> ({e.roleName || e.role})</span>
                  </>
                ) : (
                  <>
                    <span className="font-medium text-ink">{e.actor}</span> signed in
                    <span className="text-muted"> · {e.roleName || e.role}</span>
                  </>
                )}
              </p>
              <p className="mt-0.5 text-xs text-faint" title={formatDate(e.at, true)}>
                {timeAgo(e.at)}
              </p>
            </div>
          </motion.li>
        );
      })}
    </StaggerList>
  );
}
