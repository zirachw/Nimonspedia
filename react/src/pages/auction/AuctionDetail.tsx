import { useParams } from "react-router-dom";
import reactLogo from "@/assets/react.svg";

export default function AuctionDetail() {
  const { id } = useParams();

  return (
    <div className="min-h-screen bg-green-100 flex flex-col items-center justify-center">
      <img src={reactLogo} alt="React" className="w-24 h-24 mb-4" />
      <h1 className="text-4xl font-bold">Auction Detail Page (ID: {id})</h1>
    </div>
  );
}
