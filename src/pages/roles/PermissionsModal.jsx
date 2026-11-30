import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/FormField';
import roleService from '../../services/roleService';
import { getErrorMessage } from '../../services/api';

/*
 * Grant permissions to a role. The list of available permissions comes from
 * the API (the backend catalog); the admin chooses which ones this role gets.
 * Grouped by module, with select-all per module and a search box.
 */
export default function PermissionsModal({ open, role, catalog, readOnly = false, onClose, onSaved }) {
  const [selected, setSelected] = useState(new Set());
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && role) {
      setSelected(new Set(role.permissions));
      setQuery('');
    }
  }, [open, role]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog
      .map((m) => ({
        ...m,
        permissions: m.permissions.filter(
          (p) => m.label.toLowerCase().includes(q) || p.label.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q),
        ),
      }))
      .filter((m) => m.permissions.length);
  }, [catalog, query]);

  const total = catalog.reduce((s, m) => s + m.permissions.length, 0);
  const initial = role ? new Set(role.permissions) : new Set();
  const changed = selected.size !== initial.size || [...selected].some((k) => !initial.has(k));

  const toggle = (key, on) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });

  const toggleModule = (m, on) =>
    setSelected((prev) => {
      const next = new Set(prev);
      m.permissions.forEach((p) => (on ? next.add(p.key) : next.delete(p.key)));
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      const res = await roleService.update(role._id, { permissions: [...selected] });
      toast.success(`Permissions saved for ${role.name}`);
      onSaved(res.data);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MotionModal
      open={open}
      onClose={onClose}
      size="xl"
      closeDisabled={saving}
      title={role ? `Permissions · ${role.name}` : 'Permissions'}
      footer={
        <>
          <span className="mr-auto text-xs text-muted">
            {selected.size} of {total} permissions granted
          </span>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {readOnly ? 'Close' : 'Cancel'}
          </Button>
          {!readOnly && (
            <Button onClick={save} loading={saving} disabled={!changed}>
              Save permissions
            </Button>
          )}
        </>
      }
    >
      {readOnly && (
        <p className="mb-4 rounded-xl border border-line bg-white/[0.03] px-3 py-2 text-xs text-muted">
          {role?.key === 'super_admin'
            ? 'Super Admin always has every permission. It cannot be changed.'
            : 'You can view these permissions but your role is not allowed to change them.'}
        </p>
      )}

      <div className="group relative mb-4">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-faint transition-colors group-focus-within:text-accent" />
        <Input placeholder="Search permissions..." className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="space-y-3">
        {filtered.map((m) => {
          const keys = m.permissions.map((p) => p.key);
          const count = keys.filter((k) => selected.has(k)).length;
          return (
            <section key={m.module} className="rounded-2xl border border-line bg-white/[0.02]">
              <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <Checkbox
                  checked={count === keys.length}
                  indeterminate={count > 0 && count < keys.length}
                  onChange={(on) => toggleModule(m, on)}
                  disabled={readOnly}
                  label={<span className="font-semibold">{m.label}</span>}
                />
                <span className="text-xs text-faint">
                  {count}/{keys.length}
                </span>
              </header>
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 p-4 sm:grid-cols-2">
                {m.permissions.map((p) => (
                  <Checkbox
                    key={p.key}
                    checked={selected.has(p.key)}
                    onChange={(on) => toggle(p.key, on)}
                    disabled={readOnly}
                    label={p.label}
                    description={p.description}
                  />
                ))}
              </div>
            </section>
          );
        })}
        {!filtered.length && <p className="py-8 text-center text-sm text-muted">No permissions match “{query}”.</p>}
      </div>
    </MotionModal>
  );
}
