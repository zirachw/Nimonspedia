import reactLogo from "@/assets/react.svg";

export default function AdminDashboard() {
  return (
    <div className="min-h-screen bg-pink-100 flex flex-col items-center justify-center">
      <img src={reactLogo} alt="React" className="w-24 h-24 mb-4" />
      <h1 className="text-4xl font-bold">Admin Dashboard Page</h1>
    </div>
  );
}
