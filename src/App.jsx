import { useEffect, useState, useRef } from 'react'
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend
} from 'recharts'
import {
  CheckCircle, LayoutDashboard, PlusCircle, Settings, Truck, Search, Package, AlignLeft, Trash2, Edit2, X, Save, User
} from 'lucide-react'

const GOOGLE_APP_URL = 'https://script.google.com/macros/s/AKfycbxjzHve76M01AcO0pqk3pw7PJHt2BXE_NWb3rzi_H_SlfJcasCCcBgtu_NG7COX8NSj/exec'
const STORAGE_KEYS = {
  activeTab: 'pipeline-os-active-tab',
  categories: 'pipeline-os-categories',
  managers: 'pipeline-os-managers',
  orders: 'pipeline-os-orders',
}

function formatDisplayDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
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
  const [categories, setCategories] = useState(() => loadStoredState(STORAGE_KEYS.categories, []))
  const [managers, setManagers] = useState(() => loadStoredState(STORAGE_KEYS.managers, []))
  const [orders, setOrders] = useState(() => loadStoredState(STORAGE_KEYS.orders, []))

  useEffect(() => {
    if (GOOGLE_APP_URL !== 'YOUR_GOOGLE_SCRIPT_URL_HERE') {
      fetch(GOOGLE_APP_URL)
        .then(res => res.json())
        .then(data => {
          setOrders(data.orders || []);
          if (data.categories) setCategories(data.categories);
          if (data.managers) setManagers(data.managers);
        })
        .catch(err => console.error("Failed to load pipeline data:", err));
    }
  }, [])

  useEffect(() => { window.localStorage.setItem(STORAGE_KEYS.activeTab, JSON.stringify(activeTab)) }, [activeTab])
  useEffect(() => { window.localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories)) }, [categories])
  useEffect(() => { window.localStorage.setItem(STORAGE_KEYS.managers, JSON.stringify(managers)) }, [managers])
  useEffect(() => { window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders)) }, [orders])

  const updateOrderInState = async (updatedOrder) => {
    const fixedOrder = { ...updatedOrder, id: updatedOrder.name };
    setOrders(current => current.map(o => o.id === updatedOrder.id ? fixedOrder : o))

    if (GOOGLE_APP_URL !== 'YOUR_GOOGLE_SCRIPT_URL_HERE') {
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
  }

  // NEW: Delete handling pipeline
  const deleteOrderFromState = async (orderToDelete) => {
    setOrders(current => current.filter(o => o.id !== orderToDelete.id));
    if (GOOGLE_APP_URL !== 'YOUR_GOOGLE_SCRIPT_URL_HERE') {
      try {
        await fetch(GOOGLE_APP_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'deleteOrder', data: orderToDelete }),
        })
      } catch (err) {
        console.error("API Error deleting order:", err)
      }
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

        <main className="flex-1 p-3 sm:p-6 lg:p-8 w-full max-w-[100vw]">
          <div className="w-full max-w-4xl mx-auto">
            {activeTab === 'new' && <OrderForm categories={categories} managers={managers} addOrder={(nextOrder) => setOrders((currentOrders) => [nextOrder, ...currentOrders])} />}
            {activeTab === 'dispatch' && <DispatchQueue categories={categories} orders={orders} managers={managers} updateOrder={updateOrderInState} deleteOrder={deleteOrderFromState} />}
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
  const handleRemoveGodRow = (index) => setFormData({ ...formData, godList: formData.godList.filter((_, i) => i !== index) });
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
      id: formData.name.trim(),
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

    if (GOOGLE_APP_URL !== 'YOUR_GOOGLE_SCRIPT_URL_HERE') {
      try {
        await fetch(GOOGLE_APP_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'addOrder', data: newOrder }),
        })
      } catch (error) { console.error('Error saving order', error) }
    }

    addOrder(newOrder)
    setSuccess(true)
    setFormData({
      manager: '', name: '', category: '', customCategory: '', model: '', description: '',
      receivedDate: new Date().toISOString().split('T')[0],
      godList: [{ name: '', qty: '' }]
    })
    window.setTimeout(() => setSuccess(false), 3000)
    setIsSubmitting(false)
  }

  return (
    <section className="w-full rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-900 tracking-tight uppercase">Create an order</h3>
      </div>

      {success && (
        <div className="mb-4 flex items-center rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800 text-xs">
          <CheckCircle className="mr-2 shrink-0" size={16} /> <span className="font-semibold">Order added successfully.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <ReactDropdown label="Assigned Manager" placeholder="Select Manager" value={formData.manager} options={managers} onChange={(val) => setFormData({ ...formData, manager: val })} />
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Received Date</label>
            <input type="date" required className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 transition-colors"
              value={formData.receivedDate} onChange={(e) => setFormData({ ...formData, receivedDate: e.target.value })} />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Party Number <span className="text-red-500">*</span></label>
          <input type="text" required placeholder="e.g. P-1002"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 placeholder:text-slate-400 transition-colors"
            value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 border-t border-slate-100 pt-3">
          <div className="flex-1">
            <ReactDropdown label="Category" placeholder="Select Category" value={formData.category} options={[...categories, 'Others']} onChange={(val) => setFormData({ ...formData, category: val })} />
          </div>
          {formData.category === 'Others' && (
            <div className="flex-1">
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Custom Category</label>
              <input type="text" required placeholder="Type custom category..." className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                value={formData.customCategory} onChange={(e) => setFormData({ ...formData, customCategory: e.target.value })} />
            </div>
          )}
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Model / Shape</label>
          <input type="text" required placeholder="e.g. 30mm round" className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 placeholder:text-slate-400"
            value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} />
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 mt-1">
          <div className="flex justify-between items-center mb-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Item Breakdown</label>
            <div className="text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md">Total: {calculatedTotal}</div>
          </div>
          <div className="flex flex-col gap-1.5">
            {formData.godList.map((item, index) => (
              <div key={index} className="flex gap-1.5 items-center">
                <input type="text" required placeholder="Item Details" className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                  value={item.name} onChange={(e) => handleGodChange(index, 'name', e.target.value)} />
                <input type="number" min="1" required placeholder="Qty" className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500 text-center"
                  value={item.qty} onChange={(e) => handleGodChange(index, 'qty', e.target.value)} />
                {formData.godList.length > 1 && (
                  <button type="button" onClick={() => handleRemoveGodRow(index)} className="text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
                )}
              </div>
            ))}
          </div>
          <button type="button" onClick={handleAddGodRow} className="mt-2 text-[10px] font-bold uppercase tracking-wider text-blue-600 hover:text-blue-800 flex items-center gap-1">
            <PlusCircle size={12} /> Add row
          </button>
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Additional Notes</label>
          <textarea placeholder="Manufacturing notes..." className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 min-h-[50px]"
            value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
        </div>

        <button type="submit" disabled={isSubmitting || calculatedTotal <= 0} className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-70 transition-all">
          {isSubmitting ? 'Logging...' : `Submit Order (${calculatedTotal})`}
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

  const totalOrdersCount = orders.length;
  const activeOrdersCount = orders.filter(o => o.status !== 'Completed').length;
  const completedOrdersCount = orders.filter(o => o.status === 'Completed').length;
  const completionRate = totalVolume > 0 ? Math.round((totalDispatched / totalVolume) * 100) : 0;

  const chartDataMap = {};
  const managerDataMap = {};

  orders.forEach(order => {
    const cat = order.category;
    if (!chartDataMap[cat]) chartDataMap[cat] = { name: cat, completed: 0, pending: 0 };

    const mgr = order.manager || 'Unassigned';
    if (!managerDataMap[mgr]) managerDataMap[mgr] = { name: mgr, activeOrders: 0, requested: 0, pending: 0, completed: 0 };

    const qty = parseInt(order.qty || 0, 10);
    let dispatched = 0;
    if (order.status === 'Completed') dispatched = qty;
    else if (order.dispatchHistory && Array.isArray(order.dispatchHistory)) {
      dispatched = order.dispatchHistory.reduce((sum, d) => sum + parseInt(d.qty || 0, 10), 0);
    }

    const pending = qty - dispatched;

    chartDataMap[cat].completed += dispatched;
    chartDataMap[cat].pending += pending;

    managerDataMap[mgr].requested += qty;
    managerDataMap[mgr].completed += dispatched;
    managerDataMap[mgr].pending += pending;
    if (order.status !== 'Completed') {
      managerDataMap[mgr].activeOrders += 1;
    }
  });

  const chartData = Object.values(chartDataMap);
  const managerData = Object.values(managerDataMap);
  const totalUniqueCategories = chartData.length;

  return (
    <div className="space-y-4 w-full">
      <div className="grid gap-2 grid-cols-2 sm:grid-cols-4 lg:grid-cols-8">
        <MetricCard title="Total Requested" value={totalVolume} accent="text-slate-900" />
        <MetricCard title="Total Dispatched" value={totalDispatched} accent="text-emerald-600" />
        <MetricCard title="Pending Volume" value={totalVolume - totalDispatched} accent="text-amber-500" />
        <MetricCard title="Complete %" value={`${completionRate}%`} accent="text-blue-600" />
        <MetricCard title="Total Orders" value={totalOrdersCount} accent="text-slate-900" />
        <MetricCard title="Active Orders" value={activeOrdersCount} accent="text-blue-600" />
        <MetricCard title="Completed" value={completedOrdersCount} accent="text-emerald-600" />
        <MetricCard title="Categories" value={totalUniqueCategories} accent="text-purple-600" />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm w-full">
        <div className="mb-3">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Active Manager Status</h3>
        </div>
        {managerData.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No managers currently active.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-medium uppercase tracking-wider">
                  <th className="pb-2 font-semibold px-2">Manager</th>
                  <th className="pb-2 font-semibold text-center px-2">Active Orders</th>
                  <th className="pb-2 font-semibold text-right px-2">Total Requested</th>
                  <th className="pb-2 font-semibold text-right px-2">Pending Pcs</th>
                  <th className="pb-2 font-semibold text-right px-2">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {managerData.map((mgr) => {
                  const percentage = mgr.requested > 0 ? Math.round((mgr.completed / mgr.requested) * 100) : 0;
                  return (
                    <tr key={mgr.name} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 font-semibold text-slate-800 flex items-center gap-1.5 px-2">
                        <User size={12} className="text-slate-400" /> {mgr.name}
                      </td>
                      <td className="py-2.5 text-center px-2">
                        <span className={`px-2 py-0.5 rounded font-bold ${mgr.activeOrders > 0 ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-400'}`}>
                          {mgr.activeOrders}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-medium text-slate-500 px-2">{mgr.requested}</td>
                      <td className="py-2.5 text-right font-medium text-amber-600 px-2">{mgr.pending}</td>
                      <td className="py-2.5 text-right px-2">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${percentage}%` }}></div>
                          </div>
                          <span className="font-bold text-slate-900 w-7">{percentage}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm w-full">
        <div className="mb-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Volume Breakdown by Category</h3>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={chartData} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 0, 0, 0.05)" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
              <YAxis stroke="#64748b" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ background: '#ffffff', borderRadius: '8px', fontSize: '11px', border: '1px solid #e2e8f0' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '5px' }} />
              <Bar dataKey="completed" name="Completed Volume" fill="#10b981" radius={[3, 3, 0, 0]} />
              <Bar dataKey="pending" name="Pending Volume" fill="#f59e0b" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}

function MetricCard({ title, value, accent }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-2 py-2.5 shadow-sm text-center flex flex-col justify-center">
      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 truncate w-full leading-tight">{title}</p>
      <p className={`mt-0.5 text-lg font-black tracking-tight ${accent} leading-none`}>{value}</p>
    </div>
  )
}

function DispatchQueue({ categories, orders, managers, updateOrder, deleteOrder }) {
  const [filterMode, setFilterMode] = useState('Active')
  const [managerFilter, setManagerFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')

  let filteredOrders = orders.filter(order => {
    const passStatus = filterMode === 'All' || (filterMode === 'Active' && order.status !== 'Completed') || (filterMode === 'Completed' && order.status === 'Completed');
    const passManager = managerFilter === 'All' || order.manager === managerFilter;

    // FIX: String cast avoids crashing if 'order.name', 'manager', or 'category' parses as numbers
    const query = searchQuery.toLowerCase().trim();
    const passSearch = query === '' ||
      (String(order.name || '').toLowerCase().includes(query)) ||
      (String(order.manager || '').toLowerCase().includes(query)) ||
      (String(order.category || '').toLowerCase().includes(query));

    return passStatus && passManager && passSearch;
  });

  filteredOrders.sort((a, b) => (a.manager || '').localeCompare(b.manager || ''));

  return (
    <div className="space-y-4 w-full">
      <div className="flex flex-col gap-3 p-4 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Search size={16} /></div>
            <input type="text" placeholder="Search orders..." className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 transition-colors" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>

          <div className="flex gap-2">
            <div className="w-36">
              <ReactDropdown value={filterMode} options={['Active', 'Completed', 'All']} onChange={(v) => setFilterMode(v)} />
            </div>
            <div className="w-44">
              <ReactDropdown value={managerFilter} options={['All', ...managers]} onChange={(v) => setManagerFilter(v)} placeholder="All Managers" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 pb-8">
        <div className="flex justify-between items-center px-1">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Queue ({filteredOrders.length})</h3>
        </div>
        {filteredOrders.map((order) => <OrderCard key={order.name} order={order} categories={categories} managers={managers} updateOrder={updateOrder} deleteOrder={deleteOrder} />)}
        {filteredOrders.length === 0 && <div className="text-center py-10 text-slate-400 text-sm border border-dashed border-slate-200 rounded-xl">No active orders found.</div>}
      </div>
    </div>
  )
}

function OrderCard({ order, categories, managers, updateOrder, deleteOrder }) {
  const [dispatchQty, setDispatchQty] = useState('');
  const [dispatchDate, setDispatchDate] = useState(new Date().toISOString().split('T')[0]);

  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);

  const dispatchHistory = Array.isArray(order.dispatchHistory) ? order.dispatchHistory : [];
  const dispatchedSoFar = dispatchHistory.reduce((sum, d) => sum + parseInt(d.qty, 10), 0);
  const totalQty = parseInt(order.qty, 10);
  const remaining = totalQty - dispatchedSoFar;
  const progressPercent = Math.min((dispatchedSoFar / totalQty) * 100, 100);

  const startEdit = () => {
    setEditForm({
      manager: order.manager || '', name: order.name || '', category: order.category || '',
      model: order.model || '', description: order.description || '', receivedDate: order.receivedDate || '',
      godDetails: order.godDetails && order.godDetails.length > 0 ? [...order.godDetails] : [{ name: '', qty: '' }]
    });
    setIsEditing(true);
  }

  const saveEdit = () => {
    const calcTotal = editForm.godDetails.reduce((sum, item) => sum + (parseInt(item.qty) || 0), 0);
    if (calcTotal <= 0) return alert("Total quantity must be > 0");

    const updated = {
      ...order, manager: editForm.manager, name: editForm.name, category: editForm.category,
      model: editForm.model, description: editForm.description, receivedDate: editForm.receivedDate,
      godDetails: editForm.godDetails.filter(g => g.name.trim() !== '' || g.qty !== ''),
      qty: calcTotal, status: dispatchedSoFar >= calcTotal ? 'Completed' : 'Partial'
    };
    updateOrder(updated);
    setIsEditing(false);
  }

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to completely delete record "${order.name}"?`)) {
      deleteOrder(order);
      setIsEditing(false);
    }
  }

  const handleDispatch = () => {
    const qty = parseInt(dispatchQty, 10);
    if (!qty || qty <= 0) return alert("Enter valid quantity.");
    if (qty > remaining) return alert(`Max dispatch is ${remaining}.`);

    const newTotalDispatched = dispatchedSoFar + qty;
    updateOrder({
      ...order,
      dispatchHistory: [...dispatchHistory, { date: dispatchDate, qty }],
      status: newTotalDispatched >= totalQty ? 'Completed' : 'Partial',
      completedDate: newTotalDispatched >= totalQty ? dispatchDate : ''
    });
    setDispatchQty('');
  };

  if (isEditing) {
    return (
      <div className="p-3 sm:p-4 rounded-xl border border-blue-200 bg-blue-50 shadow-sm w-full relative text-sm">
        <div className="flex justify-between items-center mb-3 border-b border-blue-100 pb-2">
          <h4 className="font-bold text-blue-800">Edit Order</h4>
          <div className="flex gap-1.5">
            <button onClick={() => setIsEditing(false)} className="p-1.5 text-slate-500 bg-white rounded border border-slate-200 hover:bg-slate-50 transition"><X size={14} /></button>
            <button onClick={saveEdit} className="p-1.5 text-white bg-blue-600 rounded flex items-center gap-1 font-semibold px-3 hover:bg-blue-700 transition shadow-sm"><Save size={14} /> Save</button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div><label className="text-[10px] font-bold text-slate-500 uppercase mb-1 block">Party Num</label><input type="text" className="w-full p-2 rounded-lg border border-slate-300 text-xs outline-none focus:border-blue-500" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
          <div><ReactDropdown label="Manager" value={editForm.manager} options={managers} onChange={v => setEditForm({ ...editForm, manager: v })} /></div>
          <div><ReactDropdown label="Category" value={editForm.category} options={[...categories, 'Others']} onChange={v => setEditForm({ ...editForm, category: v })} /></div>
          <div><label className="text-[10px] font-bold text-slate-500 uppercase mb-1 block">Model</label><input type="text" className="w-full p-2 rounded-lg border border-slate-300 text-xs outline-none focus:border-blue-500" value={editForm.model} onChange={e => setEditForm({ ...editForm, model: e.target.value })} /></div>
        </div>

        <div className="mb-3 bg-white p-2.5 rounded-lg border border-slate-200">
          <label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block">Breakdown</label>
          {editForm.godDetails.map((item, idx) => (
            <div key={idx} className="flex gap-1.5 mb-1.5">
              <input type="text" className="flex-1 p-1.5 rounded border border-slate-300 text-xs outline-none focus:border-blue-500" value={item.name} onChange={e => { const nd = [...editForm.godDetails]; nd[idx].name = e.target.value; setEditForm({ ...editForm, godDetails: nd }); }} />
              <input type="number" className="w-14 p-1.5 rounded border border-slate-300 text-xs text-center outline-none focus:border-blue-500" value={item.qty} onChange={e => { const nd = [...editForm.godDetails]; nd[idx].qty = e.target.value; setEditForm({ ...editForm, godDetails: nd }); }} />
              <button onClick={() => { const nd = editForm.godDetails.filter((_, i) => i !== idx); setEditForm({ ...editForm, godDetails: nd }); }} className="p-1.5 text-red-500 hover:bg-red-50 rounded transition"><Trash2 size={14} /></button>
            </div>
          ))}
          <button onClick={() => setEditForm({ ...editForm, godDetails: [...editForm.godDetails, { name: '', qty: '' }] })} className="text-blue-600 text-[10px] font-bold uppercase mt-1 flex items-center gap-1 hover:text-blue-800 transition"><PlusCircle size={12} /> Add Item</button>
        </div>
        <div><textarea className="w-full p-2 rounded-lg border border-slate-300 text-xs h-14 outline-none focus:border-blue-500" placeholder="Notes..." value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>

        {/* NEW: Explicit Total Removal Action Button */}
        <div className="mt-3 pt-2 border-t border-blue-100 flex justify-end">
          <button type="button" onClick={handleDelete} className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors border border-red-200">
            <Trash2 size={14} /> Delete Record Permanently
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-blue-300 transition w-full relative">
      <button onClick={startEdit} className="absolute top-4 right-4 p-1.5 bg-slate-50 border border-slate-100 text-slate-400 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-200 rounded-md transition z-10 shadow-sm">
        <Edit2 size={14} />
      </button>

      <div className="flex justify-between items-start pr-8 w-full">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-900 text-lg">{order.name}</span>
            {order.manager && <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{order.manager}</span>}
          </div>
          <div className="flex gap-1.5 text-[10px] font-semibold mt-1">
            <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 border border-slate-200">IN: {formatDisplayDate(order.receivedDate || order.date)}</span>
            {order.completedDate && <span className="bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded text-emerald-700">OUT: {formatDisplayDate(order.completedDate)}</span>}
          </div>
          <div className="text-sm font-semibold text-slate-800 mt-2">
            {order.category}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Model: <span className="font-medium text-slate-700">{order.model}</span></div>
        </div>
      </div>

      <div className="w-full mt-1">
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider mb-1.5">
          <span className="text-emerald-600">{dispatchedSoFar} Done</span>
          <span className="text-slate-400">{totalQty} Total</span>
        </div>
        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
        </div>
      </div>

      {order.status !== 'Completed' && (
        <div className="flex gap-2 w-full pt-2">
          <div className="relative w-1/3">
            <span className="absolute -top-2 left-2 bg-white px-1 text-[8px] font-bold uppercase text-slate-400">Qty</span>
            <input type="number" max={remaining} placeholder={`Max ${remaining}`} value={dispatchQty} onChange={e => setDispatchQty(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500" />
          </div>
          <div className="relative w-1/3">
            <span className="absolute -top-2 left-2 bg-white px-1 text-[8px] font-bold uppercase text-slate-400">Date</span>
            <input type="date" value={dispatchDate} onChange={e => setDispatchDate(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500" />
          </div>
          <button onClick={handleDispatch} className="w-1/3 rounded-xl bg-blue-600 text-white font-semibold text-xs flex justify-center items-center hover:bg-blue-700 shadow-sm transition"><Truck size={12} className="mr-1 sm:hidden" /> <span className="hidden sm:inline mr-1"><Truck size={14} /></span> Dispatch</button>
        </div>
      )}

      {(order.godDetails?.length > 0 || order.description) && (
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs mt-1">
          {order.godDetails?.length > 0 && (
            <div className={order.description ? "mb-2" : ""}>
              <div className="text-[9px] font-bold uppercase text-slate-400 mb-1.5 tracking-wider">Item Breakdown</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                {order.godDetails.map((g, idx) => (
                  <div key={idx} className="flex justify-between border-b border-slate-200/50 pb-1 last:border-0">
                    <span className="font-medium text-slate-700">{g.name}</span>
                    <span className="text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[10px] font-medium">Qty: {g.qty}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {order.description && (
            <div className={order.godDetails?.length > 0 ? "pt-2 border-t border-slate-200/50" : ""}>
              <div className="text-[9px] font-bold uppercase text-slate-400 mb-1 tracking-wider">Additional Notes</div>
              <div className="text-slate-600 whitespace-pre-wrap">{order.description}</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ManagerConfig({ categories, setCategories, managers, setManagers }) {
  const [newCat, setNewCat] = useState('')
  const [newManager, setNewManager] = useState('')

  const handleAddCategory = async (event) => {
    event.preventDefault()
    const cleanCat = newCat.trim();
    if (categories.includes(cleanCat) || !cleanCat) return
    setCategories([...categories, cleanCat])
    setNewCat('')

    if (GOOGLE_APP_URL !== 'YOUR_GOOGLE_SCRIPT_URL_HERE') {
      try {
        await fetch(GOOGLE_APP_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'addCategory', data: { category: cleanCat } }),
        })
      } catch (err) { console.error(err) }
    }
  }

  const handleAddManager = async (event) => {
    event.preventDefault()
    const cleanManager = newManager.trim();
    if (managers.includes(cleanManager) || !cleanManager) return
    setManagers([...managers, cleanManager])
    setNewManager('')

    if (GOOGLE_APP_URL !== 'YOUR_GOOGLE_SCRIPT_URL_HERE') {
      try {
        await fetch(GOOGLE_APP_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'addManager', data: { manager: cleanManager } }),
        })
      } catch (err) { console.error(err) }
    }
  }

  return (
    <div className="max-w-4xl space-y-4 w-full">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">Add Manager</h3>
        <form onSubmit={handleAddManager} className="mt-3 flex gap-2">
          <input type="text" placeholder="e.g. Manager Rohan" required className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-blue-500 transition-colors" value={newManager} onChange={(event) => setNewManager(event.target.value)} />
          <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-sm text-white shadow-sm hover:bg-blue-700 transition-colors">Add</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {managers.map((m) => <span key={m} className="rounded border border-blue-200 bg-blue-50 text-blue-700 px-2.5 py-1 text-xs font-semibold">{m}</span>)}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">Add Category</h3>
        <form onSubmit={handleAddCategory} className="mt-3 flex gap-2">
          <input type="text" placeholder="e.g. Acrylic Keychain" required className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-blue-500 transition-colors" value={newCat} onChange={(event) => setNewCat(event.target.value)} />
          <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-sm text-white shadow-sm hover:bg-slate-800 transition-colors">Add</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((cat) => <span key={cat} className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">{cat}</span>)}
        </div>
      </section>
    </div>
  )
}

function NavButton({ active, onClick, icon, text }) {
  return (
    <button onClick={onClick} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition ${active ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}>
      {icon} <span className="font-medium text-sm">{text}</span>
    </button>
  )
}

function MobileNavButton({ active, onClick, icon, text }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center justify-center w-full py-1.5 gap-1 transition ${active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'}`}>
      {icon} <span className="text-[9px] font-bold uppercase tracking-wider">{text}</span>
    </button>
  )
}

function ReactDropdown({ label, value, onChange, options, placeholder = "Select...", disabled }) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {label && <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</label>}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`flex w-full items-center justify-between rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:bg-white cursor-pointer ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${isOpen ? 'border-blue-500 ring-2 ring-blue-500/20 bg-white' : ''}`}
      >
        <span className={value ? "text-slate-900 truncate" : "text-slate-400 truncate"}>{value || placeholder}</span>
        <svg className={`h-4 w-4 text-slate-400 transition-transform flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {isOpen && !disabled && (
        <ul className="absolute z-[100] mt-1.5 max-h-48 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl">
          {options.length === 0 ? (
            <li className="px-3 py-2 text-xs text-slate-500">No options</li>
          ) : (
            options.map(opt => (
              <li
                key={opt}
                className={`cursor-pointer px-3 py-2 text-sm transition-colors hover:bg-blue-50 hover:text-blue-700 flex justify-between items-center ${value === opt ? 'bg-blue-50/60 text-blue-700 font-semibold' : 'text-slate-700'}`}
                onClick={() => { onChange(opt); setIsOpen(false); }}
              >
                <span className="truncate mr-2">{opt}</span>
                {value === opt && <CheckCircle size={14} className="text-blue-600 flex-shrink-0" />}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}