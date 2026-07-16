import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Loader2, Globe, Shield, Clock, CreditCard, X } from 'lucide-react';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import ConfirmationModal from '../../components/ConfirmationModal';
import Drawer from '../../components/Drawer';
import ImageUpload from '../../components/ImageUpload';
import api from '../../api';

const Restaurants = () => {
  const navigate = useNavigate();
  const [showDrawer, setShowDrawer] = useState(false);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Modal State
  const [modalConfig, setModalConfig] = useState({ isOpen: false, storeId: null, currentStatus: null });

  // Form State
  const [formData, setFormData] = useState({
    name: '', 
    slug: '', 
    description: '',
    cuisineType: '',
    timezone: 'Asia/Kolkata', 
    avgWaitTime: '15-20 mins',
    logo: '',
    coverImage: '',
    razorpayKey: '',
    razorpaySecret: '',
    adminName: '', 
    adminEmail: '', 
    adminPassword: ''
  });

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    try {
      const response = await api.get('/stores');
      setStores(response.data.data);
    } catch (err) {
      console.error('Failed to fetch stores', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload = {
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        cuisineType: formData.cuisineType,
        timezone: formData.timezone,
        avgWaitTime: formData.avgWaitTime,
        logo: formData.logo || undefined,
        coverImage: formData.coverImage || undefined,
        razorpay: {
          keyId: formData.razorpayKey || null,
          keySecret: formData.razorpaySecret || null
        },
        adminName: formData.adminName,
        adminEmail: formData.adminEmail,
        adminPassword: formData.adminPassword
      };

      await api.post('/stores', payload);
      setShowDrawer(false);
      resetForm();
      setLoading(true);
      fetchStores();
    } catch (err) {
      console.error('Failed to create store:', err);
      const msg = err.response?.data?.errors 
        ? err.response.data.errors.map(e => `${e.field}: ${e.message}`).join(', ')
        : err.response?.data?.message || 'Failed to create restaurant';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '', slug: '', description: '', cuisineType: '', timezone: 'Asia/Kolkata', 
      avgWaitTime: '15-20 mins', logo: '', coverImage: '', razorpayKey: '', razorpaySecret: '',
      adminName: '', adminEmail: '', adminPassword: ''
    });
    setError('');
  };

  const handleToggleStatus = (storeId, isActive) => {
    if (isActive) {
      setModalConfig({
        isOpen: true,
        storeId,
        type: 'deactivate',
        title: 'Deactivate Restaurant',
        message: 'Are you sure you want to deactivate this restaurant? All associated admin and customer access will be suspended immediately.',
        confirmText: 'Yes, Deactivate'
      });
    } else {
      setModalConfig({
        isOpen: true,
        storeId,
        type: 'activate',
        title: 'Activate Restaurant',
        message: 'Are you sure you want to activate this restaurant? All associated admin and customer access will be restored immediately.',
        confirmText: 'Yes, Activate'
      });
    }
  };

  const confirmToggleStatus = async () => {
    try {
      if (modalConfig.type === 'deactivate') {
        await api.patch(`/stores/${modalConfig.storeId}/deactivate`);
      } else {
        await api.patch(`/stores/${modalConfig.storeId}/activate`);
      }
      fetchStores();
      setModalConfig({ isOpen: false, storeId: null, type: null });
    } catch (err) {
      console.error(err);
    }
  };


  const filteredStores = stores.filter(store => 
    store.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    store.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const columns = [
    { header: 'Restaurant Name', accessor: 'name', render: (row) => (
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-light-bg border border-border-light flex items-center justify-center overflow-hidden shadow-inner">
          {row.logo ? <img src={row.logo} alt="" className="w-full h-full object-cover" /> : <Globe className="w-5 h-5 text-text-muted" />}
        </div>
        <div>
          <div className="font-medium text-text-primary">{row.name}</div>
          <div className="text-xs text-text-muted">/{row.slug}</div>
        </div>
      </div>
    )},
    { header: 'Cuisine', accessor: 'cuisine', render: (row) => <span className="text-sm font-medium px-2 py-1 bg-light-bg rounded-md text-text-secondary">{row.cuisine}</span> },
    { header: 'Status', accessor: 'status', render: (row) => <StatusBadge status={row.status} /> },
    { header: 'Created', accessor: 'created' },
    { header: 'Actions', accessor: 'actions', render: (row) => (
      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <button 
          onClick={() => navigate(`/superadmin/restaurants/${row.id}`)}
          className="px-4 py-1.5 text-xs font-bold rounded-lg bg-info/10 text-info hover:bg-info/20 transition-all active:scale-95"
        >
          View Details
        </button>
        <button 
          onClick={() => handleToggleStatus(row.id, row.rawStatus)}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all active:scale-95 ${
            row.rawStatus 
              ? 'bg-error/10 text-error hover:bg-error/20' 
              : 'bg-success/10 text-success hover:bg-success/20'
          }`}
        >
          {row.rawStatus ? 'Deactivate' : 'Activate'}
        </button>
      </div>
    )}
  ];

  const data = filteredStores.map(store => ({
    id: store._id,
    name: store.name,
    slug: store.slug,
    logo: store.logo,
    cuisine: store.cuisineType || 'General',
    rawStatus: store.isActive,
    status: store.isActive ? 'Active' : 'Inactive',
    created: new Date(store.createdAt).toLocaleDateString()
  }));

  return (
    <div className="h-full flex flex-col relative">
      {/* Page Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Restaurants</h2>
          <p className="text-sm text-text-secondary mt-1">Manage all tenant restaurants and their settings</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowDrawer(true); }}
          className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-primary/20 flex items-center gap-2 active:scale-95"
        >
          <Plus className="w-5 h-5" /> Add Restaurant
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex gap-4 mb-6">
        <div className="relative w-[340px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input 
            type="text" 
            placeholder="Search by name or slug..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-card-white shadow-sm transition-all"
          />
        </div>
      </div>

      {/* Table Section */}
      <div className="flex-1 min-h-0 relative bg-card-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
         {loading ? (
           <div className="absolute inset-0 flex justify-center items-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
         ) : (
           <DataTable 
             columns={columns} 
             data={data} 
             onRowClick={(row) => navigate(`/superadmin/restaurants/${row.id}`)}
           />
         )}
      </div>

      {/* Deactivation/Activation Confirmation Modal */}
      <ConfirmationModal 
        isOpen={modalConfig.isOpen}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        onConfirm={confirmToggleStatus}
        title={modalConfig.title || 'Confirm Action'}
        message={modalConfig.message || ''}
        confirmText={modalConfig.confirmText || 'Confirm'}
        type={modalConfig.type === 'deactivate' ? 'danger' : 'primary'}
      />

      {/* Slide-over Drawer - Add Restaurant */}
      <Drawer
        isOpen={showDrawer}
        onClose={() => setShowDrawer(false)}
        title="Add New Restaurant"
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-8 pb-20">
          {error && (
            <div className="p-3 bg-error/10 border border-error/20 text-error text-sm rounded-lg font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-6">
            <ImageUpload 
              value={formData.logo}
              onChange={(url) => setFormData({...formData, logo: url})}
              label="Store Logo"
            />
            <ImageUpload 
              value={formData.coverImage}
              onChange={(url) => setFormData({...formData, coverImage: url})}
              label="Cover Image"
            />
          </div>

          {/* Section: Basic Info */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-primary">
              <Globe className="w-4 h-4" />
              <h4 className="text-xs font-bold uppercase tracking-wider">Basic Details</h4>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Restaurant Name *</label>
                <input 
                  type="text" required value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  placeholder="e. Spice Garden" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Unique Slug *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-sm">/</span>
                  <input 
                    type="text" required value={formData.slug}
                    onChange={(e) => setFormData({...formData, slug: e.target.value})}
                    className="w-full pl-6 pr-3 py-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                    placeholder="spice-garden" 
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Cuisine Type</label>
                <input 
                  type="text" value={formData.cuisineType}
                  onChange={(e) => setFormData({...formData, cuisineType: e.target.value})}
                  className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  placeholder="e.g. Italian, Indian" 
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Short Description</label>
                <textarea 
                  rows="2" value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none text-sm" 
                  placeholder="A brief overview of the restaurant..." 
                />
              </div>
            </div>
          </section>

          {/* Section: Operations */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-primary">
              <Clock className="w-4 h-4" />
              <h4 className="text-xs font-bold uppercase tracking-wider">Operations</h4>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Timezone</label>
                <select 
                  value={formData.timezone}
                  onChange={(e) => setFormData({...formData, timezone: e.target.value})}
                  className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white transition-all cursor-pointer"
                >
                  <option>Asia/Kolkata</option>
                  <option>UTC</option>
                  <option>Europe/London</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Avg Wait Time</label>
                <input 
                  type="text" value={formData.avgWaitTime}
                  onChange={(e) => setFormData({...formData, avgWaitTime: e.target.value})}
                  className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  placeholder="e.g. 15-20 mins" 
                />
              </div>
            </div>
          </section>

          {/* Section: Payments */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-primary">
              <CreditCard className="w-4 h-4" />
              <h4 className="text-xs font-bold uppercase tracking-wider">Payment Settings (Razorpay)</h4>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Key ID</label>
                <input 
                  type="text" value={formData.razorpayKey}
                  onChange={(e) => setFormData({...formData, razorpayKey: e.target.value})}
                  className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  placeholder="rzp_live_..." 
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Key Secret</label>
                <input 
                  type="password" value={formData.razorpaySecret}
                  onChange={(e) => setFormData({...formData, razorpaySecret: e.target.value})}
                  className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  placeholder="••••••••••••" 
                />
              </div>
            </div>
          </section>

          {/* Section: Admin Account */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-primary">
              <Shield className="w-4 h-4" />
              <h4 className="text-xs font-bold uppercase tracking-wider">Primary Admin Account</h4>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Full Name *</label>
                <input 
                  type="text" required value={formData.adminName}
                  onChange={(e) => setFormData({...formData, adminName: e.target.value})}
                  className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Email Address *</label>
                  <input 
                    type="email" required value={formData.adminEmail}
                    onChange={(e) => setFormData({...formData, adminEmail: e.target.value})}
                    className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-text-secondary uppercase mb-1.5">Temp Password *</label>
                  <input 
                    type="password" required value={formData.adminPassword}
                    onChange={(e) => setFormData({...formData, adminPassword: e.target.value})}
                    className="w-full p-3 border border-border-light rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" 
                  />
                </div>
              </div>
            </div>
          </section>

          <div className="pt-8 flex gap-4">
            <button 
              type="button" 
              onClick={() => setShowDrawer(false)} 
              className="flex-1 py-3 border border-border-light bg-white rounded-xl font-bold text-text-secondary hover:bg-light-bg transition-all"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={submitting}
              className="flex-1 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 active:scale-95 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Restaurant'}
            </button>
          </div>
        </form>
      </Drawer>
    </div>
  );
};

export default Restaurants;
