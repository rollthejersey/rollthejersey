import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft, Search } from "lucide-react";
import SEOHead from "@/components/SEOHead";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-background px-4">
      <SEOHead title="Page Not Found" description="The page you are looking for does not exist." noindex />
      <div className="text-center max-w-md">
        <div className="relative mb-6">
          <span className="text-[clamp(6rem,20vw,10rem)] font-bold leading-none tracking-tighter text-foreground/5 select-none">
            404
          </span>
          <div className="absolute inset-0 flex items-center justify-center">
            <Search className="h-12 w-12 md:h-16 md:w-16 text-foreground/20" strokeWidth={1} />
          </div>
        </div>

        <h1 className="text-[clamp(1.25rem,3vw,2rem)] uppercase tracking-[0.2em] font-medium mb-3">
          Page Not Found
        </h1>
        <p className="text-muted-foreground text-[clamp(0.8rem,1.5vw,1rem)] leading-relaxed mb-8 font-normal">
          The page you're looking for doesn't exist or has been moved. Let's get you back on track.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/">
            <Button className="w-full sm:w-auto" arrow>
              <Home className="h-4 w-4 mr-1" />
              Back to Home
            </Button>
          </Link>
          <Link to="/shop">
            <Button variant="outline" className="w-full sm:w-auto">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Browse Shop
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
