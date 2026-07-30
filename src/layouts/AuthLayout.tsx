import { Outlet } from "react-router-dom";

export function AuthLayout() {
  return (
    <div className="flex justify-center py-6">
      <div className="w-full max-w-sm">
        <Outlet />
      </div>
    </div>
  );
}
