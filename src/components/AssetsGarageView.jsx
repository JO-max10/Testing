import { useState } from 'react';
import { addDaysISO, daysBetween, formatINR, getTodayISO } from '../utils/finance';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomSelect } from './CustomSelect';
import { Icon } from './Icons';

export function AssetsGarageView({
  snapshot,
  onAddAsset,
  onUpdateAsset,
  onToggleAssetBudget,
  onContributeAsset,
  onCompleteService,
  onDeleteAsset,
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState('Bike');
  const [nextServiceDate, setNextServiceDate] = useState(addDaysISO(getTodayISO(), 90));
  const [estimatedCost, setEstimatedCost] = useState('');
  const [savedSoFar, setSavedSoFar] = useState('0');
  const [intervalDays, setIntervalDays] = useState('90');
  const [serviceNote, setServiceNote] = useState('');

  // Inline Edit state for existing vehicles/assets
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    type: 'Bike',
    nextServiceDate: '',
    estimatedCost: '',
    savedSoFar: '0',
    intervalDays: '180',
    serviceNote: '',
  });

  const handleNextServiceDateChange = (newDate) => {
    setNextServiceDate(newDate);
    if (newDate) {
      const diff = daysBetween(getTodayISO(), newDate);
      setIntervalDays(String(Math.max(1, diff)));
    }
  };

  const handleIntervalDaysChange = (val) => {
    setIntervalDays(val);
    const num = Number(val);
    if (num > 0) {
      setNextServiceDate(addDaysISO(getTodayISO(), num));
    }
  };

  const startEdit = (asset) => {
    setEditingId(asset.id);
    setEditForm({
      name: asset.name,
      type: asset.type || 'Bike',
      nextServiceDate: asset.nextServiceDate || getTodayISO(),
      estimatedCost: String(asset.estimatedCost),
      savedSoFar: String(asset.savedSoFar || 0),
      intervalDays: String(asset.intervalDays || 180),
      serviceNote: asset.serviceNote || '',
    });
  };

  const handleEditDateChange = (newDate) => {
    const diff = newDate ? Math.max(1, daysBetween(getTodayISO(), newDate)) : Number(editForm.intervalDays) || 180;
    setEditForm((prev) => ({
      ...prev,
      nextServiceDate: newDate,
      intervalDays: String(diff),
    }));
  };

  const handleEditIntervalChange = (val) => {
    const num = Number(val);
    setEditForm((prev) => ({
      ...prev,
      intervalDays: val,
      nextServiceDate: num > 0 ? addDaysISO(getTodayISO(), num) : prev.nextServiceDate,
    }));
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    const cost = Number(editForm.estimatedCost);
    if (!editForm.name.trim() || !cost || cost <= 0 || !editForm.nextServiceDate) return;
    onUpdateAsset(editingId, {
      name: editForm.name.trim(),
      type: editForm.type,
      nextServiceDate: editForm.nextServiceDate,
      estimatedCost: cost,
      savedSoFar: Math.max(0, Number(editForm.savedSoFar) || 0),
      intervalDays: Math.max(1, Number(editForm.intervalDays) || 180),
      serviceNote: editForm.serviceNote.trim() || 'Periodic service & maintenance',
    });
    setEditingId(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cost = Number(estimatedCost);
    if (!name.trim() || !cost || cost <= 0 || !nextServiceDate) return;
    onAddAsset({
      name: name.trim(),
      type,
      nextServiceDate,
      estimatedCost: cost,
      savedSoFar: Math.max(0, Number(savedSoFar) || 0),
      intervalDays: Math.max(1, Number(intervalDays) || 90),
      serviceNote: serviceNote.trim() || 'Periodic service & maintenance',
      includeInBudget: true,
    });
    setName('');
    setEstimatedCost('');
    setSavedSoFar('0');
    setServiceNote('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Summary Header */}
      <div className="grid-3">
        <div className="kpi-card highlight">
          <span className="kpi-label">Monthly Micro-Save for Assets</span>
          <div className="kpi-value mono">{formatINR(snapshot.totalAssetMonthlySave)}/mo</div>
          <span className="kpi-meta">
            Just {formatINR(Math.ceil(snapshot.totalAssetMonthlySave / 30))}/day set aside for
            bike, car &amp; gear
          </span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Tracked Vehicles &amp; Items</span>
          <div className="kpi-value mono">{snapshot.assetsComputed.length}</div>
          <span className="kpi-meta">
            {snapshot.dueSoonAssets.length > 0
              ? `${snapshot.dueSoonAssets.length} due within 15 days or overdue`
              : 'All service schedules healthy'}
          </span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Total Upcoming Service Value</span>
          <div className="kpi-value mono">
            {formatINR(
              snapshot.assetsComputed.reduce((acc, a) => acc + a.remainingCost, 0)
            )}
          </div>
          <span className="kpi-meta">Remaining across all tracked assets</span>
        </div>
      </div>

      {/* Add Vehicle / Asset Form */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Add Bike, Car, Appliance or Personal Asset</h2>
            <p className="card-subtitle">
              Update Next Service Date or Interval Days—both stay synced automatically and calculate
              your monthly micro-saving.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label>Vehicle / Asset Name</label>
              <input
                className="input"
                placeholder="e.g. Honda Activa, Swift Car, Laptop"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>Asset Type</label>
              <CustomSelect
                value={type}
                onChange={setType}
                options={[
                  { value: 'Bike', label: 'Bike / Scooter' },
                  { value: 'Car', label: 'Car / SUV' },
                  { value: 'Appliance', label: 'Home Appliance (AC/RO)' },
                  { value: 'Electronics', label: 'Laptop / Phone / Gear' },
                  { value: 'Other', label: 'Personal Use / Other' },
                ]}
              />
            </div>

            <div className="field">
              <label>Next Service / Renewal Date</label>
              <CustomDatePicker value={nextServiceDate} onChange={handleNextServiceDateChange} />
            </div>

            <div className="field">
              <label>Service Interval (Days)</label>
              <input
                className="input mono"
                type="number"
                min="1"
                step="1"
                value={intervalDays}
                onChange={(e) => handleIntervalDaysChange(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Estimated Service Cost (₹)</label>
              <input
                className="input mono"
                type="number"
                min="1"
                step="1"
                placeholder="3500"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>Already Saved (₹)</label>
              <input
                className="input mono"
                type="number"
                min="0"
                step="1"
                value={savedSoFar}
                onChange={(e) => setSavedSoFar(e.target.value)}
              />
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              display: 'flex',
              gap: 12,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <input
              className="input"
              style={{ flex: 1, minWidth: 240 }}
              placeholder="Service note (e.g. Engine oil, filter, insurance renewal)"
              value={serviceNote}
              onChange={(e) => setServiceNote(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              <Icon name="plus" size={16} />
              Add to Garage &amp; Auto-Calculate
            </button>
          </div>
        </form>
      </div>

      {/* Asset Cards Grid */}
      <div className="grid-2">
        {snapshot.assetsComputed.length === 0 ? (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 32 }}>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              No vehicles or assets added yet. Add your bike, car, or appliance above to start
              auto-saving small monthly amounts.
            </p>
          </div>
        ) : (
          snapshot.assetsComputed.map((asset) => {
            const pillClass =
              asset.status === 'overdue'
                ? 'red'
                : asset.status === 'soon'
                ? 'amber'
                : asset.status === 'upcoming'
                ? 'blue'
                : 'emerald';

            if (editingId === asset.id) {
              return (
                <form
                  key={asset.id}
                  onSubmit={handleSaveEdit}
                  className="card"
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.95rem' }}>Edit Service Schedule</strong>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="form-grid">
                    <div className="field">
                      <label>Name</label>
                      <input
                        className="input"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Type</label>
                      <CustomSelect
                        value={editForm.type}
                        onChange={(val) => setEditForm({ ...editForm, type: val })}
                        options={[
                          { value: 'Bike', label: 'Bike / Scooter' },
                          { value: 'Car', label: 'Car / SUV' },
                          { value: 'Appliance', label: 'Home Appliance (AC/RO)' },
                          { value: 'Electronics', label: 'Laptop / Phone / Gear' },
                          { value: 'Other', label: 'Personal Use / Other' },
                        ]}
                      />
                    </div>
                    <div className="field">
                      <label>Next Service Date</label>
                      <CustomDatePicker
                        value={editForm.nextServiceDate}
                        onChange={handleEditDateChange}
                      />
                    </div>
                    <div className="field">
                      <label>Service Interval (Days)</label>
                      <input
                        className="input mono"
                        type="number"
                        min="1"
                        step="1"
                        value={editForm.intervalDays}
                        onChange={(e) => handleEditIntervalChange(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>Est. Cost (₹)</label>
                      <input
                        className="input mono"
                        type="number"
                        min="1"
                        step="1"
                        value={editForm.estimatedCost}
                        onChange={(e) =>
                          setEditForm({ ...editForm, estimatedCost: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Already Saved (₹)</label>
                      <input
                        className="input mono"
                        type="number"
                        min="0"
                        step="1"
                        value={editForm.savedSoFar}
                        onChange={(e) =>
                          setEditForm({ ...editForm, savedSoFar: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Service Note</label>
                    <input
                      className="input"
                      value={editForm.serviceNote}
                      onChange={(e) => setEditForm({ ...editForm, serviceNote: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Icon name="check" size={14} />
                    Save Changes
                  </button>
                </form>
              );
            }

            return (
              <div key={asset.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                        {asset.name}
                      </h3>
                      <span className="pill neutral">{asset.type}</span>
                      <span className={`pill ${pillClass}`}>{asset.statusLabel}</span>
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {asset.serviceNote} • Interval: {asset.intervalDays || 180} days
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => startEdit(asset)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onDeleteAsset(asset.id)}
                      title="Delete asset"
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                </div>

                {/* Micro-save highlight box */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                    gap: 10,
                    padding: 12,
                    borderRadius: 12,
                    background: 'var(--bg-surface-muted)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                      SERVICE DATE
                    </div>
                    <div className="mono" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      {asset.nextServiceDate}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      ~{asset.exactMonthsLeft} months
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                      MONTHLY SAVE
                    </div>
                    <div
                      className="mono"
                      style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--brand-primary)' }}
                    >
                      {formatINR(asset.monthlySave)}/mo
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      ({formatINR(asset.dailySave)}/day)
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                      EST. COST
                    </div>
                    <div className="mono" style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                      {formatINR(asset.estimatedCost)}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Left: {formatINR(asset.remainingCost)}
                    </div>
                  </div>
                </div>

                {/* Sinking Fund Progress */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      marginBottom: 5,
                    }}
                  >
                    <span>Sinking Fund Saved</span>
                    <span className="mono" style={{ fontWeight: 700 }}>
                      {formatINR(asset.savedSoFar)} / {formatINR(asset.estimatedCost)} (
                      {asset.progressPct}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${asset.progressPct}%`,
                        background:
                          asset.progressPct >= 100
                            ? 'var(--brand-emerald)'
                            : 'var(--brand-primary)',
                      }}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    paddingTop: 4,
                  }}
                >
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={asset.includeInBudget !== false}
                      onChange={() => onToggleAssetBudget(asset.id)}
                    />
                    Auto-deduct from salary
                  </label>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {asset.remainingCost > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          onContributeAsset(
                            asset.id,
                            Math.min(asset.remainingCost, Math.max(100, asset.monthlySave))
                          )
                        }
                      >
                        + Save {formatINR(Math.min(asset.remainingCost, Math.max(100, asset.monthlySave)))}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        onCompleteService(
                          asset.id,
                          addDaysISO(getTodayISO(), asset.intervalDays || 180)
                        )
                      }
                    >
                      <Icon name="check" size={14} />
                      Service Done
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
