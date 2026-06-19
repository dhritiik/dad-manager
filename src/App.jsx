import { useEffect, useState, useRef } from 'react'
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend
} from 'recharts'
import {
  CheckCircle, LayoutDashboard, PlusCircle, Settings, Truck, Search, Package, AlignLeft, Trash2
} from 'lucide-react'

const GOOGLE_APP_URL = 'https://script.google.com/macros/s/AKfycbxjzHve76M01AcO0pqk3pw7PJHt2BXE_NWb3rzi_H_SlfJcasCCcBgtu_NG7COX8NSj/exec'
const STORAGE_KEYS = {
  activeTab: 'pipeline-os-active-tab',
  categories: 'pipeline-os-categories',
  managers: 'pipeline-os-managers',
  orders: 'pipeline-os-orders',
}

const INITIAL_CATEGORIES = ['Glass Keychain', 'Metal Keychain', 'Glass Magnet', 'Metal Magnet']
const INITIAL_MANAGERS = ['Manager A', 'Manager B', 'Manager C']

// Helper function to format dates into a readable string (e.g., Jun 19, 2026)
function formatDisplayDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString; // Fallback if parsing fails
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

function loadStoredState(storageKey, fallbackValue) {
  if (typeof window === 'undefined') return fallbackValue
  try {
    const storedValue = window.localStorage.getItem(storageKey)
    return storedValue ? JSON.parse(storedValue) : fallbackValue
  } catch {
    return fallbackValue
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState(() => loadStoredState(STORAGE_KEYS.activeTab, 'new'))
  const [categories, setCategories] = useState(() => loadStoredState(STORAGE_KEYS.categories, INITIAL_CATEGORIES))
  const [managers, setManagers] = useState(() => loadStoredState(STORAGE_KEYS.managers, INITIAL_MANAGERS))
  const [orders, setOrders] = useState(() => loadStoredState(STORAGE_KEYS.orders, []))

  useEffect(() => {
    fetch(GOOGLE_APP_URL)
      .then(res => res.json())
      .then(data => setOrders(data))
      .catch(err => console.error("Failed to load pipeline data:", err));
  }, [])

  useEffect(() => { window.localStorage.setItem(STORAGE_KEYS.activeTab, JSON.stringify(activeTab)) }, [activeTab])
  useEffect(() => { window.localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories)) }, [categories])
  useEffect(() => { window.localStorage.setItem(STORAGE_KEYS.managers, JSON.stringify(managers)) }, [managers])
  useEffect(() => { window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders)) }, [orders])

  const updateOrderInState = async (updatedOrder) => {
    setOrders(current => current.map(o => o.id === updatedOrder.id ? updatedOrder : o))
    try {
      await fetch(GOOGLE_APP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'updateOrder', data: updatedOrder }),
      })
    } catch (err) {
      console.error("API Error updating order:", err)
    }
  }

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-500/30 overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.05),transparent_35%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.03),transparent_30%)]" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1600px] flex-col lg:flex-row pb-[90px] lg:pb-0">
        <div className="lg:hidden sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur-md">
          <h1 className="text-xl font-black tracking-tight text-slate-900">Pipeline<span className="text-blue-600">OS</span></h1>
          <div className="flex gap-2 text-xs font-medium">
            <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-600">{orders.length} Orders</span>
          </div>
        </div>

        <aside className="hidden lg:flex flex-col border-r border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur xl:w-80 lg:w-72">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-blue-600">Pipeline</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Pipeline<span className="text-blue-600">OS</span></h1>
            <p className="mt-3 max-w-xs text-sm leading-6 text-slate-500">A lightweight order desk for dispatching orders and managing production.</p>
          </div>
          <nav className="space-y-2 flex-1">
            <NavButton active={activeTab === 'new'} onClick={() => setActiveTab('new')} icon={<PlusCircle size={20} />} text="New Order" />
            <NavButton active={activeTab === 'dispatch'} onClick={() => setActiveTab('dispatch')} icon={<Package size={20} />} text="Dispatch Pipeline" />
            <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard size={20} />} text="Analytics" />
            <NavButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<Settings size={20} />} text="Manager Config" />
          </nav>
        </aside>

        <main className="flex-1 p-4 sm:p-8 lg:p-10 w-full max-w-[100vw]">
          <div className="w-full">
            {activeTab === 'new' && <OrderForm categories={categories} managers={managers} addOrder={(nextOrder) => setOrders((currentOrders) => [nextOrder, ...currentOrders])} />}
            {activeTab === 'dispatch' && <DispatchQueue orders={orders} managers={managers} updateOrder={updateOrderInState} />}
            {activeTab === 'dashboard' && <AnalyticsDashboard orders={orders} />}
            {activeTab === 'settings' && <ManagerConfig categories={categories} setCategories={setCategories} managers={managers} setManagers={setManagers} />}
          </div>
        </main>

        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 flex justify-around border-t border-slate-200 bg-white/95 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur-xl">
          <MobileNavButton active={activeTab === 'new'} onClick={() => setActiveTab('new')} icon={<PlusCircle size={22} />} text="New" />
          <MobileNavButton active={activeTab === 'dispatch'} onClick={() => setActiveTab('dispatch')} icon={<Package size={22} />} text="Queue" />
          <MobileNavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard size={22} />} text="Metrics" />
          <MobileNavButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<Settings size={22} />} text="Config" />
        </nav>
      </div>
    </div>
  )
}

function OrderForm({ categories, managers, addOrder }) {
  const [formData, setFormData] = useState({
    manager: '', name: '', category: '', customCategory: '', model: '', description: '',
    receivedDate: new Date().toISOString().split('T')[0],
    godList: [{ name: '', qty: '' }]
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const calculatedTotal = formData.godList.reduce((sum, item) => sum + (parseInt(item.qty) || 0), 0);

  const handleAddGodRow = () => setFormData({ ...formData, godList: [...formData.godList, { name: '', qty: '' }] });

  const handleRemoveGodRow = (index) => {
    const newList = formData.godList.filter((_, i) => i !== index);
    setFormData({ ...formData, godList: newList });
  };

  const handleGodChange = (index, field, value) => {
    const newList = [...formData.godList];
    newList[index][field] = value;
    setFormData({ ...formData, godList: newList });
  };

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (calculatedTotal <= 0) return alert("Total quantity must be greater than 0. Please add items.");
    if (!formData.name.trim()) return alert("Party Number is required.");
    if (!formData.manager.trim()) return alert("Please select a Manager.");

    setIsSubmitting(true)
    const finalCategory = formData.category === 'Others' ? formData.customCategory : formData.category;

    if (!finalCategory.trim()) {
      alert("Please specify a category.");
      setIsSubmitting(false);
      return;
    }

    const cleanedGodList = formData.godList.filter(g => g.name.trim() !== '' || g.qty !== '');

    const newOrder = {
      id: formData.name.trim(), // Name is the unique ID now
      manager: formData.manager,
      name: formData.name.trim(),
      date: new Date().toISOString().split('T')[0],
      category: finalCategory,
      model: formData.model || 'N/A',
      qty: calculatedTotal,
      description: formData.description,
      godDetails: cleanedGodList,
      status: 'Pending',
      receivedDate: formData.receivedDate,
      completedDate: '',
      dispatchHistory: []
    }

    try {
      await fetch(GOOGLE_APP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'addOrder', data: newOrder }),
      })

      addOrder(newOrder)
      setSuccess(true)
      setFormData({
        manager: '', name: '', category: '', customCategory: '', model: '', description: '',
        receivedDate: new Date().toISOString().split('T')[0],
        godList: [{ name: '', qty: '' }]
      })
      window.setTimeout(() => setSuccess(false), 3000)
    } catch (error) {
      console.error('Error saving order', error)
    }
    setIsSubmitting(false)
  }

  return (
    <section className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-slate-900">Create an order</h3>
        <p className="mt-1 text-sm text-slate-500">Assign orders to managers and build the order breakdown.</p>
      </div>

      {success && (
        <div className="mb-5 flex items-center rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
          <CheckCircle className="mr-3 shrink-0" size={20} />
          <span className="text-sm font-medium">Order added successfully.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-5 sm:gap-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <SearchableSelect
            label="Assigned Manager"
            value={formData.manager}
            options={managers}
            onChange={(val) => setFormData({ ...formData, manager: val })}
          />
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">Received Date</label>
            <input
              type="date" required
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white"
              value={formData.receivedDate}
              onChange={(event) => setFormData((current) => ({ ...current, receivedDate: event.target.value }))}
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Party Number <span className="text-red-500">*</span></label>
          <input
            type="text" required placeholder="e.g. P-1002 (Must be unique)"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white placeholder:text-slate-400"
            value={formData.name}
            onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 border-t border-slate-100 pt-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">Category</label>
            <div className="relative">
              <select
                required
                className="w-full appearance-none rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 pr-10 text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="" disabled>Select category...</option>
                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                <option value="Others">Others (Type Custom)</option>
              </select>
              <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
              </div>
            </div>
          </div>

          {formData.category === 'Others' && (
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Custom Category</label>
              <input
                type="text" required placeholder="Type custom category..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white"
                value={formData.customCategory}
                onChange={(e) => setFormData({ ...formData, customCategory: e.target.value })}
              />
            </div>
          )}

          <div className={formData.category === 'Others' ? "md:col-span-2" : ""}>
            <label className="mb-2 block text-sm font-medium text-slate-700">Model / Shape</label>
            <input
              type="text" required placeholder="e.g. 30mm round, custom star, etc."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white placeholder:text-slate-400"
              value={formData.model}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <div className="flex justify-between items-end mb-4">
            <label className="block text-sm font-medium text-slate-700">Item Breakdown (Gods & Quantities)</label>
            <div className="text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-lg">
              Total: {calculatedTotal}
            </div>
          </div>

          <div className="space-y-3">
            {formData.godList.map((item, index) => (
              <div key={index} className="flex gap-2 items-center">
                <input
                  type="text" required placeholder="God Name / Item Details"
                  className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white"
                  value={item.name}
                  onChange={(e) => handleGodChange(index, 'name', e.target.value)}
                />
                <input
                  type="number" min="1" required placeholder="Qty"
                  className="w-24 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white text-center"
                  value={item.qty}
                  onChange={(e) => handleGodChange(index, 'qty', e.target.value)}
                />
                {formData.godList.length > 1 && (
                  <button type="button" onClick={() => handleRemoveGodRow(index)} className="p-2 text-slate-400 hover:text-red-500 transition">
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button type="button" onClick={handleAddGodRow} className="mt-3 flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition">
            <PlusCircle size={16} /> Add another item
          </button>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
            <AlignLeft size={16} className="text-slate-400" /> Additional Notes
          </label>
          <textarea
            placeholder="Add any extra manufacturing notes here..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white placeholder:text-slate-400 min-h-[80px] resize-y"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>

        <button
          type="submit" disabled={isSubmitting || calculatedTotal <= 0}
          className="mt-2 inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-70 sm:w-auto sm:px-8 sm:py-3.5"
        >
          {isSubmitting ? 'Logging...' : `Submit Order (${calculatedTotal} items)`}
        </button>
      </form>
    </section>
  )
}

function AnalyticsDashboard({ orders }) {
  const totalVolume = orders.reduce((sum, order) => sum + Number.parseInt(order.qty || 0, 10), 0);
  let totalDispatched = 0;
  orders.forEach(o => {
    if (o.status === 'Completed') totalDispatched += parseInt(o.qty || 0, 10);
    else if (o.dispatchHistory && Array.isArray(o.dispatchHistory)) o.dispatchHistory.forEach(d => totalDispatched += parseInt(d.qty || 0, 10));
  });

  const activeBatchesCount = orders.filter(o => o.status !== 'Completed').length;
  const completedBatchesCount = orders.filter(o => o.status === 'Completed').length;

  const chartDataMap = {};
  orders.forEach(order => {
    const cat = order.category;
    if (!chartDataMap[cat]) chartDataMap[cat] = { name: cat, completed: 0, pending: 0 };
    const qty = parseInt(order.qty || 0, 10);
    let dispatched = 0;
    if (order.status === 'Completed') dispatched = qty;
    else if (order.dispatchHistory && Array.isArray(order.dispatchHistory)) dispatched = order.dispatchHistory.reduce((sum, d) => sum + parseInt(d.qty || 0, 10), 0);
    chartDataMap[cat].completed += dispatched;
    chartDataMap[cat].pending += (qty - dispatched);
  });

  const chartData = Object.values(chartDataMap);

  return (
    <div className="space-y-5 sm:space-y-6 w-full max-w-6xl">
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        <MetricCard title="Total Requested" value={totalVolume} accent="text-slate-900" />
        <MetricCard title="Total Dispatched" value={totalDispatched} accent="text-emerald-600" />
        <MetricCard title="Pending Volume" value={totalVolume - totalDispatched} accent="text-amber-500" />
        <MetricCard title="Active Orders" value={activeBatchesCount} accent="text-blue-600" />
        <MetricCard title="Completed Orders" value={completedBatchesCount} accent="text-slate-400" />
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-slate-900">Volume Breakdown by Category</h3>
        </div>
        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 0, 0, 0.05)" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" tickLine={false} axisLine={false} tick={{ fontSize: 13, fill: '#64748b' }} />
              <YAxis stroke="#64748b" tickLine={false} axisLine={false} tick={{ fontSize: 13, fill: '#64748b' }} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ background: '#ffffff', borderRadius: '12px', fontSize: '14px', color: '#0f172a' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '13px', paddingTop: '20px' }} />
              <Bar dataKey="completed" name="Completed Volume" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="pending" name="Pending Volume" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}

function DispatchQueue({ orders, managers, updateOrder }) {
  const [filterMode, setFilterMode] = useState('Active')
  const [managerFilter, setManagerFilter] = useState('All')
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [searchQuery, setSearchQuery] = useState('')

  let filteredOrders = orders.filter(order => {
    const passStatus = filterMode === 'All' ||
      (filterMode === 'Active' && order.status !== 'Completed') ||
      (filterMode === 'Completed' && order.status === 'Completed');

    const passManager = managerFilter === 'All' || order.manager === managerFilter;

    const orderDate = new Date(order.receivedDate || order.date);
    const passStart = dateRange.start ? orderDate >= new Date(dateRange.start) : true;
    const passEnd = dateRange.end ? orderDate <= new Date(dateRange.end) : true;

    const query = searchQuery.toLowerCase().trim();
    const passSearch = query === '' ||
      (order.name?.toLowerCase().includes(query)) ||
      (order.manager?.toLowerCase().includes(query)) ||
      (order.category?.toLowerCase().includes(query));

    return passStatus && passManager && passStart && passEnd && passSearch;
  });

  filteredOrders.sort((a, b) => (a.manager || '').localeCompare(b.manager || ''));

  return (
    <div className="space-y-5 sm:space-y-6 w-full">
      <div className="flex flex-col gap-4 p-5 rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative w-full">
          <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"><Search size={18} /></div>
          <input
            type="text" placeholder="Search by party number, manager, or category..."
            className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-3.5 pl-11 pr-4 text-slate-900 outline-none focus:border-blue-500"
            value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end pt-2 border-t border-slate-100">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Pipeline View</label>
            <div className="relative mt-2">
              <select
                className="w-full appearance-none rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 sm:py-2.5 pr-10 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
                value={filterMode} onChange={e => setFilterMode(e.target.value)}
              >
                <option value="Active">Active Queue</option>
                <option value="Completed">Completed Only</option>
                <option value="All">All Lifecycles</option>
              </select>
              <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
              </div>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Manager</label>
            <div className="relative mt-2">
              <select
                className="w-full appearance-none rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 sm:py-2.5 pr-10 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
                value={managerFilter} onChange={e => setManagerFilter(e.target.value)}
              >
                <option value="All">All Managers</option>
                {managers.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
              </div>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Received After</label>
            <input
              type="date"
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 sm:py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
              value={dateRange.start} onChange={e => setDateRange({ ...dateRange, start: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Received Before</label>
            <input
              type="date"
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 sm:py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
              value={dateRange.end} onChange={e => setDateRange({ ...dateRange, end: e.target.value })}
            />
          </div>
          <button
            onClick={() => { setDateRange({ start: '', end: '' }); setSearchQuery(''); setManagerFilter('All'); }}
            className="mt-2 sm:mt-0 rounded-xl border border-slate-300 bg-white px-4 py-3 sm:py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition sm:h-[42px]"
          >
            Clear Filters
          </button>
        </div>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
        <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between">
          <div><h3 className="text-lg font-semibold text-slate-900">Execution Queue</h3></div>
          <div className="mt-2 sm:mt-0 px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg border border-slate-200">{filteredOrders.length} records found</div>
        </div>

        <div className="flex flex-col gap-4">
          {filteredOrders.map((order) => <OrderCard key={order.name} order={order} updateOrder={updateOrder} />)}
        </div>
      </section>
    </div>
  )
}

function OrderCard({ order, updateOrder }) {
  const [dispatchQty, setDispatchQty] = useState('');
  const [dispatchDate, setDispatchDate] = useState(new Date().toISOString().split('T')[0]);

  const dispatchHistory = Array.isArray(order.dispatchHistory) ? order.dispatchHistory : [];
  const dispatchedSoFar = dispatchHistory.reduce((sum, d) => sum + parseInt(d.qty, 10), 0);
  const totalQty = parseInt(order.qty, 10);
  const remaining = totalQty - dispatchedSoFar;
  const progressPercent = Math.min((dispatchedSoFar / totalQty) * 100, 100);

  const handleDispatch = () => {
    const qty = parseInt(dispatchQty, 10);
    if (!qty || qty <= 0) return alert("Please enter a valid dispatch quantity.");
    if (qty > remaining) return alert(`Cannot dispatch more than remaining (${remaining}).`);

    const newHistory = [...dispatchHistory, { date: dispatchDate, qty }];
    const newTotalDispatched = dispatchedSoFar + qty;

    const updatedOrder = {
      ...order,
      dispatchHistory: newHistory,
      status: newTotalDispatched >= totalQty ? 'Completed' : 'Partial',
      completedDate: newTotalDispatched >= totalQty ? dispatchDate : ''
    };

    updateOrder(updatedOrder);
    setDispatchQty('');
    setDispatchDate(new Date().toISOString().split('T')[0]);
  };

  return (
    <div className="flex flex-col gap-4 p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-blue-300 transition w-full">
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-5 w-full">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4 xl:w-2/5">
          <div className="flex-shrink-0">
            <div className="font-bold text-slate-900 text-lg tracking-tight">{order.name}</div>
            {order.manager && <div className="text-sm font-medium text-blue-600 mt-0.5 truncate max-w-[200px] sm:max-w-xs">{order.manager}</div>}
            <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] font-medium tracking-wide">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-600">IN: {formatDisplayDate(order.receivedDate || order.date)}</span>
              {order.completedDate && <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-emerald-700">OUT: {formatDisplayDate(order.completedDate)}</span>}
            </div>
          </div>

          <div className="h-px w-full bg-slate-100 sm:h-auto sm:self-stretch sm:w-px sm:mx-2 hidden sm:block"></div>

          <div>
            <div className="text-base font-semibold text-slate-900">{order.category}</div>
            <div className="text-sm text-slate-500 mt-1">Model: <span className="text-slate-700 font-medium">{order.model}</span></div>
          </div>
        </div>

        <div className="xl:w-1/4 w-full pt-1">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-emerald-600">{dispatchedSoFar} Done</span>
            <span className="text-slate-500">{totalQty} Total</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 shadow-inner">
            <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
          </div>
        </div>

        <div className="xl:w-1/3 flex justify-start xl:justify-end mt-1 xl:mt-0 pt-4 border-t border-slate-100 xl:border-0 xl:pt-0">
          {order.status === 'Completed' ? (
            <span className="inline-flex w-full xl:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-50 px-5 py-3.5 text-sm font-semibold text-emerald-700 border border-emerald-200">
              <CheckCircle size={18} /> Fully Dispatched
            </span>
          ) : (
            <div className="flex flex-col sm:flex-row w-full items-end gap-3 sm:gap-2">
              <div className="flex w-full gap-3 sm:w-auto sm:gap-2">
                <div className="w-1/2 sm:w-24 flex flex-col">
                  <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Qty</label>
                  <input
                    type="number" max={remaining} placeholder={`Max ${remaining}`}
                    value={dispatchQty} onChange={e => setDispatchQty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
                  />
                </div>
                <div className="w-1/2 sm:w-[140px] flex flex-col">
                  <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Date</label>
                  <input
                    type="date"
                    value={dispatchDate} onChange={e => setDispatchDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
                  />
                </div>
              </div>
              <button onClick={handleDispatch} className="mt-1 sm:mt-0 w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:bg-blue-700 h-[42px]">
                <Truck size={16} /> <span className="sm:hidden xl:inline">Dispatch</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {(order.description || (order.godDetails && order.godDetails.length > 0)) && (
        <div className="mt-2 w-full rounded-xl bg-slate-50 p-4 border border-slate-100 flex flex-col sm:flex-row gap-4">
          {order.godDetails && order.godDetails.length > 0 && (
            <div className="flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Item Breakdown</div>
              <ul className="space-y-1">
                {order.godDetails.map((g, idx) => (
                  <li key={idx} className="flex justify-between items-center text-sm border-b border-slate-200/60 pb-1 last:border-0">
                    <span className="text-slate-700 font-medium">{g.name}</span>
                    <span className="text-slate-500 bg-white px-2 py-0.5 rounded text-xs border border-slate-200">Qty: {g.qty}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {order.description && (
            <div className="flex-1 sm:border-l sm:border-slate-200 sm:pl-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Additional Notes</div>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{order.description}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function MetricCard({ title, value, accent }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
      <p className={`mt-2 text-3xl font-black tracking-tight ${accent}`}>{value}</p>
    </div>
  )
}

function ManagerConfig({ categories, setCategories, managers, setManagers }) {
  const [newCat, setNewCat] = useState('')
  const [newManager, setNewManager] = useState('')

  const handleAddCategory = (event) => {
    event.preventDefault()
    const cleanCat = newCat.trim();
    if (categories.includes(cleanCat) || !cleanCat) return
    setCategories([...categories, cleanCat])
    setNewCat('')
  }

  const handleAddManager = (event) => {
    event.preventDefault()
    const cleanManager = newManager.trim();
    if (managers.includes(cleanManager) || !cleanManager) return
    setManagers([...managers, cleanManager])
    setNewManager('')
  }

  return (
    <div className="max-w-4xl space-y-5 sm:space-y-6 w-full">

      {/* Manager Configuration */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Add Order Manager</h3>
        <p className="mt-1 text-sm text-slate-500">Add names of managers to assign orders and organize the pipeline.</p>
        <form onSubmit={handleAddManager} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text" placeholder="e.g. Manager Rohan" required
            className="flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
            value={newManager} onChange={(event) => setNewManager(event.target.value)}
          />
          <button type="submit" className="rounded-2xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 transition shadow-md">Add Manager</button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-3 text-sm text-slate-500">Current Managers:</p>
          <div className="flex flex-wrap gap-2">
            {managers.map((m) => (
              <span key={m} className="rounded-md border border-slate-200 bg-blue-50 text-blue-700 px-3 py-1.5 text-xs font-semibold">
                {m}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Category Configuration */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Add Base Category</h3>
        <p className="mt-1 text-sm text-slate-500">Add new permanent category options to your main dropdown.</p>
        <form onSubmit={handleAddCategory} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text" placeholder="e.g. Acrylic Keychain" required
            className="flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
            value={newCat} onChange={(event) => setNewCat(event.target.value)}
          />
          <button type="submit" className="rounded-2xl bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-800 transition shadow-md">Add Category</button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-3 text-sm text-slate-500">Current Base Categories:</p>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span key={cat} className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
                {cat}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

function StatChip({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
      <p className="text-[10px] uppercase tracking-widest text-slate-500">{label}</p>
      <p className="mt-0.5 text-lg font-bold text-slate-900">{value}</p>
    </div>
  )
}

function NavButton({ active, onClick, icon, text }) {
  return (
    <button onClick={onClick} className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition ${active ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
      {icon} <span className="font-medium">{text}</span>
    </button>
  )
}

function MobileNavButton({ active, onClick, icon, text }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center justify-center w-full py-2 gap-1 transition ${active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'}`}>
      {icon} <span className="text-[10px] font-bold uppercase tracking-wider">{text}</span>
    </button>
  )
}

function SearchableSelect({ label, value, onChange, options, disabled }) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState(value || '')
  const wrapperRef = useRef(null)

  useEffect(() => { setSearch(value || '') }, [value])

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false)
        if (search !== value) setSearch(value || '')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [search, value])

  const filteredOptions = options.filter(opt => opt.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="relative" ref={wrapperRef}>
      <label className="mb-2 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <input
          type="text" value={search}
          onChange={(e) => { setSearch(e.target.value); setIsOpen(true) }}
          onClick={() => setIsOpen(true)} disabled={disabled}
          placeholder={disabled ? "Select category first..." : "Type to filter or select..."}
          className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 pr-10 text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-slate-100 disabled:border-dashed placeholder:text-slate-400"
        />
        {!disabled && (
          <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
            <svg className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
          </div>
        )}
      </div>

      {isOpen && !disabled && (
        <ul className="absolute z-[100] mt-2 max-h-52 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-2 shadow-lg">
          {filteredOptions.length === 0 ? (
            <li className="px-4 py-3 text-sm text-slate-500">No options found</li>
          ) : (
            filteredOptions.map(opt => (
              <li key={opt} className="cursor-pointer px-4 py-3 text-sm text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700" onClick={() => { onChange(opt); setSearch(opt); setIsOpen(false) }}>
                {opt}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}