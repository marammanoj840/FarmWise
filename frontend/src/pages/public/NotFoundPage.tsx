import { Link } from "react-router-dom";
import { Compass, Home, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-2xl items-center justify-center px-4 py-12">
      <Card className="w-full space-y-5 text-center">
        <span className="inline-flex rounded-full bg-[#F18B45]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#9C4710] dark:bg-[#F18B45]/20 dark:text-[#F8B687]">
          404 • Page Not Found
        </span>
        <h1 className="font-display text-3xl font-extrabold text-[#17283D] dark:text-[#F5F1E8] sm:text-4xl">
          The page you requested could not be found
        </h1>
        <p className="mx-auto max-w-md text-sm text-[#667085] dark:text-[#A9B4C4]">
          The route may have moved or is unavailable. Return to FarmWise home, explore live marketplace products, or open Crop Intelligence.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/">
            <Button variant="primary" icon={<Home className="h-4 w-4" />}>
              Back to Home
            </Button>
          </Link>
          <Link to="/marketplace">
            <Button variant="accent" icon={<ShoppingBag className="h-4 w-4" />}>
              Explore Marketplace
            </Button>
          </Link>
          <Link to="/crop-recommendations">
            <Button variant="outline" icon={<Compass className="h-4 w-4" />}>
              Crop Intelligence
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
