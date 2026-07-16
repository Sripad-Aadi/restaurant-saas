import React from 'react';
import { User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const TopHeader = ({ breadcrumb, isSuperAdmin }) => {
  const { user, logout } = useAuth();

  const settingsPath = isSuperAdmin ? '/superadmin/settings' : '/admin/settings';
  
  return (
    <header className="h-[64px] bg-card-white border-b border-border-light flex items-center justify-between px-6 sticky top-0 z-10 w-full">
      <div className="flex items-center gap-4">
        <h2 className="text-text-primary font-semibold text-lg">{breadcrumb}</h2>
      </div>
      
      <div className="flex items-center gap-4">
        
        <div className="h-8 w-px bg-border-light"></div>
        
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-sm font-semibold text-text-primary">{user?.name || 'Administrator'}</span>
            <span className="text-xs text-text-muted cursor-pointer hover:text-error" onClick={logout}>Logout</span>
          </div>
          <Link to={settingsPath} title="Profile Settings" className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center font-bold hover:bg-primary/20 hover:scale-105 transition-all">
            <User className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </header>
  );
};

export default TopHeader;
