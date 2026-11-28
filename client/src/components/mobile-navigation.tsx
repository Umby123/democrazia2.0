import { useState } from "react";
import { Home, FileText, BarChart3, User } from "lucide-react";
import { Link, useLocation } from "wouter";

export default function MobileNavigation() {
  const [location] = useLocation();
  
  const isActive = (path: string) => {
    if (path === "/" && location === "/") return true;
    if (path !== "/" && location.startsWith(path)) return true;
    return false;
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 lg:hidden z-50">
      <div className="grid grid-cols-4 gap-1 p-2">
        <Link href="/">
          <button className={`flex flex-col items-center py-2 px-1 rounded-lg transition-colors ${
            isActive("/") 
              ? "text-institutional-500 bg-institutional-50" 
              : "text-slate-500 hover:text-slate-700"
          }`}>
            <Home className="h-5 w-5 mb-1" />
            <span className="text-xs font-medium">Home</span>
          </button>
        </Link>
        
        <Link href="/proposte-cittadine">
          <button className={`flex flex-col items-center py-2 px-1 rounded-lg transition-colors ${
            isActive("/proposte-cittadine")
              ? "text-institutional-500 bg-institutional-50"
              : "text-slate-500 hover:text-slate-700"
          }`}>
            <FileText className="h-5 w-5 mb-1" />
            <span className="text-xs">Proposte</span>
          </button>
        </Link>
        
        <button className="flex flex-col items-center py-2 px-1 text-slate-500 hover:text-slate-700 rounded-lg transition-colors">
          <BarChart3 className="h-5 w-5 mb-1" />
          <span className="text-xs">Statistiche</span>
        </button>
        
        {/*
        <button className="flex flex-col items-center py-2 px-1 text-slate-500 hover:text-slate-700 rounded-lg transition-colors relative">
          <Bell className="h-5 w-5 mb-1" />
          <span className="text-xs">Notifiche</span>
          <span className="absolute top-1 right-2 w-2 h-2 bg-rejection-500 rounded-full"></span>
        </button>
        */}
        
        <button className="flex flex-col items-center py-2 px-1 text-slate-500 hover:text-slate-700 rounded-lg transition-colors">
          <User className="h-5 w-5 mb-1" />
          <span className="text-xs">Profilo</span>
        </button>
      </div>
    </div>
  );
}
