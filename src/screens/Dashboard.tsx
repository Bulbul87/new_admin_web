
import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
 
} from "recharts";

import {
  FaUsers,
  FaUserTie,
  FaDollarSign,
} from "react-icons/fa";

import {
  Layers3,
  CalendarDays,
  ArrowUpRight,
  Users,
  ClipboardList,
  Receipt,
  BriefcaseBusiness,
  Activity,
  FileBadge,
  Tag,
  Route,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import {
  getAllUsers,
  getAllProviders,
  getAdminStats,
} from "../service/admin.service";

import {
  serviceApi,
  type ServiceCatalogCategory,
} from "../service/service_catlog";



// ==========================================
// THEME
// ==========================================

const THEME = {
  navy: "#14344A",
  blue: "#163A5F",
  sky: "#34B7EA",
  teal: "#13A995",
  green: "#16A36A",
  background: "#F4F7FC",
  text: "#18364D",
  muted: "#8291A5",
  border: "#E8EDF4",
};

// ==========================================
// TOOLTIP
// ==========================================

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;

  return (
    <div
      style={{
        background: "#fff",
        padding: "12px 16px",
        borderRadius: 12,
        border: "1px solid #E8EDF4",
        boxShadow: "0 8px 25px rgba(20,52,74,0.12)",
      }}
    >
      <p style={{ margin: 0, fontWeight: 700, color: THEME.navy }}>
        {label}
      </p>
      <p style={{ margin: "6px 0 0", color: THEME.sky, fontWeight: 700 }}>
        {payload[0].name || "Total"}: {payload[0].value}
      </p>
    </div>
  );
};

// ==========================================
// REUSABLE KPI CARD
// ==========================================

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
  gradient: string;
  iconBackground: string;
  onClick?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  gradient,
  iconBackground,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      style={{
        background: gradient,
        borderRadius: 20,
        padding: "22px",
        color: "#fff",
        position: "relative",
        overflow: "hidden",
        cursor: onClick ? "pointer" : "default",
        minHeight: 150,
        boxShadow: "0 8px 22px rgba(20,52,74,0.10)",
        transition: "transform .25s, box-shadow .25s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.boxShadow =
          "0 14px 28px rgba(20,52,74,0.18)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow =
          "0 8px 22px rgba(20,52,74,0.10)";
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 150,
          height: 150,
          borderRadius: "50%",
          background: "rgba(255,255,255,0.08)",
          right: -55,
          top: -65,
        }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, opacity: 0.9 }}>
          {title}
        </span>

        <div
          style={{
            width: 43,
            height: 43,
            borderRadius: 13,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: iconBackground,
            color: "#fff",
          }}
        >
          {icon}
        </div>
      </div>

      <h2
        style={{
          fontSize: 31,
          fontWeight: 800,
          margin: "17px 0 5px",
          position: "relative",
          letterSpacing: "-1px",
        }}
      >
        {value}
      </h2>

      <div
        style={{
          fontSize: 11,
          opacity: 0.85,
          position: "relative",
        }}
      >
        {subtitle}
      </div>

      {onClick && (
        <ArrowUpRight
          size={17}
          style={{
            position: "absolute",
            bottom: 18,
            right: 18,
            opacity: 0.7,
          }}
        />
      )}
    </div>
  );
};

// ==========================================
// PANEL
// ==========================================

const Panel: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ title, subtitle, action, children, style }) => (
  <div
    style={{
      background: "#fff",
      border: `1px solid ${THEME.border}`,
      borderRadius: 19,
      padding: 22,
      boxShadow: "0 4px 18px rgba(20,52,74,0.035)",
      minWidth: 0,
      ...style,
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        marginBottom: 20,
      }}
    >
      <div>
        <h3
          style={{
            margin: 0,
            color: THEME.navy,
            fontSize: 17,
            fontWeight: 750,
          }}
        >
          {title}
        </h3>

        {subtitle && (
          <p
            style={{
              margin: "5px 0 0",
              fontSize: 11,
              color: THEME.muted,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>

      {action}
    </div>

    {children}
  </div>
);

const ProgressRow = ({
  title,
  value,
  total,
  color,
}: {
  title: string;
  value: number;
  total: number;
  color: string;
}) => {
  const percentage =
    total > 0 ? Math.min((value / total) * 100, 100) : 0;

  const showBottomText = title !== "Not Verified";

  return (
    <div style={{ marginBottom: 19 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 8,
          gap: 10,
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 650, color: THEME.text }}>
          {title}
        </span>

        <span style={{ fontSize: 12, fontWeight: 750, color: THEME.navy }}>
          {total > 0 ? `${Math.round(percentage)}%` : "—"}
        </span>
      </div>

      <div
        style={{
          height: 9,
          borderRadius: 20,
          background: "#EDF1F6",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${percentage}%`,
            height: "100%",
            background: color,
            borderRadius: 20,
            transition: "width .5s ease",
          }}
        />
      </div>

      {showBottomText && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 6,
            color: THEME.muted,
            fontSize: 10,
          }}
        >
          <span>{value.toLocaleString()} completed / verified</span>
          <span>{Math.max(total - value, 0).toLocaleString()} remaining</span>
        </div>
      )}
    </div>
  );
};
// ==========================================
// DASHBOARD
// ==========================================

const Dashboard: React.FC = () => {
  const navigate = useNavigate();

  const [services, setServices] = useState<ServiceCatalogCategory[]>([]);
  const [totalServices, setTotalServices] = useState(0);
  const [totalCategories, setTotalCategories] = useState(0);

  const [statsData, setStatsData] = useState<any>({
    users: { total: 0 },
    providers: { total: 0, verified: 0 },
    bookings: { total: 0, completed: 0 },
    revenue: { total: 0 },
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ========================================
  // FETCH DATA
  // ========================================

  useEffect(() => {
    let mounted = true;

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [
          usersData,
          providersData,
          catalogData,
          statsRes,
        ] = await Promise.all([
          getAllUsers(),
          getAllProviders(),
          serviceApi.getServiceCatalog({ isActive: true }),
          getAdminStats(),
        ]);

        if (!mounted) return;

        console.log("USERS API:", usersData);
        console.log("PROVIDERS API:", providersData);
        console.log("SERVICE CATALOG:", catalogData);
        console.log("ADMIN STATS:", statsRes);

        const categories = catalogData?.categories || [];

        setServices(categories);

        setTotalCategories(
          catalogData?.totalCategories ?? categories.length
        );

        const calculatedServices = categories.reduce(
          (total, category) =>
            total + (category.services?.length || 0),
          0
        );

        setTotalServices(
          catalogData?.totalServices ?? calculatedServices
        );

        setStatsData(statsRes || {});
      } catch (err) {
        console.error("Dashboard Error:", err);
        if (mounted) setError("Unable to load dashboard data.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchDashboardData();

    return () => {
      mounted = false;
    };
  }, []);

  // ========================================
  // COUNTS
  // ========================================

  const totalUsers = Number(statsData?.users?.total || 0);

  const totalProviders = Number(statsData?.providers?.total || 0);

  const verifiedProviders = Math.min(
    Number(statsData?.providers?.verified || 0),
    totalProviders
  );

  const unverifiedProviders = Math.max(
    totalProviders - verifiedProviders,
    0
  );

  const totalBookings = Number(statsData?.bookings?.total || 0);

  const completedBookings = Math.min(
    Number(statsData?.bookings?.completed || 0),
    totalBookings
  );

  const remainingBookings = Math.max(
    totalBookings - completedBookings,
    0
  );

  const totalRevenue = Number(statsData?.revenue?.total || 0);

  const formatNumber = (value: number) =>
    value.toLocaleString("en-US");

  const formatCurrency = (value: number) =>
    `$${value.toLocaleString("en-US", {
      maximumFractionDigits: 2,
    })}`;

  // ========================================
  // CHART DATA
  // ========================================

  const servicesChartData = useMemo(
    () =>
      services.map((category) => ({
        category: category.categoryName,
        count: category.services?.length || 0,
      })),
    [services]
  );

  // Completed vs remaining bookings.
  // Remaining is NOT assumed to be cancelled or pending.
  const bookingPieData = [
    { name: "Completed", value: completedBookings },
    { name: "Not Completed", value: remainingBookings },
  ];



  const chartColors = ["#13A995", "#E7EDF4"];

  // ========================================
  // QUICK ACTIONS
  // ========================================

  const quickActions = [
    {
      title: "Manage status",
      subtitle: "View all status updates",
       icon: <Activity size={17} />,
      color: "#2385E8",
      bg: "#EAF3FF",
      onClick: () =>
        navigate("/statustemplates")
    },
    {
      title: "License Management",
      subtitle: "view all licenses",
      icon: <FileBadge size={17} />,
      color: "#13A995",
      bg: "#E6F8F5",
      onClick: () =>
        navigate("/licenses")
    },
    {
      title: "Manage Services",
      subtitle: "Services & categories",
      icon: <Layers3 size={19} />,
      color: "#8B63D9",
      bg: "#F2EDFF",
      onClick: () => navigate("/services"),
    },
    {
      title: "Payment Receipts",
      subtitle: "View transactions",
      icon: <Receipt size={19} />,
      color: "#D38A2F",
      bg: "#FFF5E7",
      onClick: () => navigate("/payment-receipts"),
    },
    {
      title: "View Pricing",
      subtitle: "Manage pricing plans",
      icon: <Tag size={19} />,
      color: "#13A995",
      bg: "#E6F8F5",
      onClick: () => navigate("/view-pricing"),
    },
     {
      title: "state milestone",
      subtitle: "view all state milestones",
      icon: <Route size={17} />,
      color: "#601b0d",
      bg: "#f7e7e3",
      onClick: () => navigate("/milesmanage"),
    }
  ];

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <div
        style={{
          marginLeft: 260,
          marginTop: 70,
          minHeight: "100vh",
          background: THEME.background,
          padding: 35,
          color: THEME.navy,
          fontWeight: 700,
        }}
      >
        Loading your dashboard...
      </div>
    );
  }

  // ========================================
  // UI
  // ========================================

  return (
    <div
      style={{
        marginLeft: 260,
        marginTop: 70,
        minHeight: "100vh",
        background: THEME.background,
        padding: "28px 30px 40px",
        boxSizing: "border-box",
        color: THEME.text,
        overflowX: "hidden",
      }}
    >
      
      {error && (
        <div
          style={{
            background: "#FFF1F0",
            color: "#C24136",
            border: "1px solid #FFD6D2",
            borderRadius: 12,
            padding: 13,
            marginBottom: 20,
            fontSize: 13,
          }}
        >
          {error} Please refresh the page to try again.
        </div>
      )}

      {/* ================================== */}
      {/* KPI CARDS */}
      {/* ================================== */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(205px, 1fr))",
          gap: 17,
          marginBottom: 23,
        }}
      >
        <StatCard
          title="Total Requesters"
          value={formatNumber(totalUsers)}
          subtitle="Registered users"
          icon={<FaUsers size={23} />}
          gradient="linear-gradient(135deg, #1689EF, #1761D5)"
          iconBackground="rgba(255,255,255,.19)"
          onClick={() =>
            navigate("/users", {
              state: { activeTab: "requester" },
            })
          }
        />

        <StatCard
          title="Total Caregivers"
          value={formatNumber(totalProviders)}
          subtitle="Registered caregivers "
          icon={<FaUserTie size={23} />}
          gradient="linear-gradient(135deg, #174766, #14344A)"
          iconBackground="rgba(255,255,255,.17)"
          onClick={() =>
            navigate("/users", {
              state: { activeTab: "provider" },
            })
          }
        />

        <StatCard
          title="Total Bookings"
          value={formatNumber(totalBookings)}
          subtitle="All bookings"
          icon={<CalendarDays size={25} />}
          gradient="linear-gradient(135deg, #13BBAA, #119786)"
          iconBackground="rgba(255,255,255,.19)"
           onClick={() =>
            navigate("/booking-history")
          }
        />

        <StatCard
          title="Overall Revenue"
          value={formatCurrency(totalRevenue)}
          subtitle="Total reported revenue"
          icon={<FaDollarSign size={24} />}
          gradient="linear-gradient(135deg, #36C987, #13A36C)"
          iconBackground="rgba(255,255,255,.19)"
        />
      </div>


      {/* ================================== */}
      {/* ANALYTICS ROW */}
      {/* ================================== */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.6fr) minmax(280px, 1fr)",
          gap: 20,
          marginBottom: 21,
        }}
      >
        {/* SERVICE CATEGORY CHART */}

        <Panel
          title="Service Categories Analytics"
          subtitle="Number of services available in each category"
          action={
            <button
              onClick={() => navigate("/services")}
              style={linkButtonStyle}
            >
              View Services <ArrowUpRight size={14} />
            </button>
          }
        >
          {servicesChartData.length === 0 ? (
            <EmptyState message="No service category data found." />
          ) : (
            <ResponsiveContainer width="100%" height={285}>
              <BarChart
                data={servicesChartData}
                margin={{ top: 10, right: 10, left: -18, bottom: 35 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E8EDF4"
                />

                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 10, fill: "#718096" }}
                  axisLine={false}
                  tickLine={false}
                  angle={-20}
                  textAnchor="end"
                  interval={0}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "#8291A5" }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip content={<CustomTooltip />} />

                <Bar
                  dataKey="count"
                  name="Services"
                  fill="#2587DC"
                  radius={[7, 7, 0, 0]}
                  barSize={34}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        {/* QUICK ACTIONS */}

        <Panel
          title="Quick Management"
          subtitle="Access important admin modules"
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 11,
            }}
          >
            {quickActions.map((action) => (
              <button
                key={action.title}
                onClick={action.onClick}
                style={{
                  background: action.bg,
                  border: "1px solid transparent",
                  borderRadius: 13,
                  padding: "16px 10px",
                  textAlign: "left",
                  cursor: "pointer",
                  color: THEME.navy,
                  minWidth: 0,
                  transition: "all .2s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = action.color;
                  e.currentTarget.style.transform = "translateY(-2px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "transparent";
                  e.currentTarget.style.transform = "translateY(0)";
                }}
              >
                <div style={{ color: action.color, marginBottom: 12 }}>
                  {action.icon}
                </div>

                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 750,
                    marginBottom: 5,
                  }}
                >
                  {action.title}
                </div>

                <div
                  style={{
                    fontSize: 9,
                    color: THEME.muted,
                  }}
                >
                  {action.subtitle}
                </div>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      {/* ================================== */}
      {/* PROGRESS + PIE CHARTS */}
      {/* ================================== */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
          gap: 20,
          marginBottom: 21,
        }}
      >
        {/* CAREGIVER VERIFICATION */}

        <Panel
          title="Caregiver Verification"
          subtitle="Caregiver verification overview"
        >
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              margin: "10px 0 25px",
            }}
          >
            <div
              style={{
                width: 145,
                height: 145,
                borderRadius: "50%",
                background: `conic-gradient(#13B99E ${
                  totalProviders
                    ? (verifiedProviders / totalProviders) * 360
                    : 0
                }deg, #E9EFF5 0deg)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  width: 113,
                  height: 113,
                  borderRadius: "50%",
                  background: "#fff",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <strong
                  style={{
                    fontSize: 28,
                    color: THEME.navy,
                  }}
                >
                  {totalProviders
                    ? `${Math.round(
                        (verifiedProviders / totalProviders) * 100
                      )}%`
                    : "—"}
                </strong>

                <span style={{ fontSize: 10, color: THEME.muted }}>
                  Verified
                </span>
              </div>
            </div>
          </div>

          <ProgressRow
            title="Verified Caregivers"
            value={verifiedProviders}
            total={totalProviders}
            color="#13B99E"
          />

          <ProgressRow
            title="Not Verified"
            value={unverifiedProviders}
            total={totalProviders}
            color="#F2A33B"
          />
        </Panel>

        {/* BOOKING COMPLETION */}

        <Panel
          title="Booking Completion"
          subtitle="Completed vs not completed bookings"
        >
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              margin: "5px 0 12px",
            }}
          >
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie
                  data={bookingPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={4}
                  stroke="none"
                >
                  {bookingPieData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={chartColors[index]}
                    />
                  ))}
                </Pie>

                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div
            style={{
              textAlign: "center",
              marginTop: -110,
              marginBottom: 73,
            }}
          >
            <div
              style={{
                color: THEME.navy,
                fontSize: 24,
                fontWeight: 850,
              }}
            >
              {formatNumber(totalBookings)}
            </div>
            <div style={{ fontSize: 10, color: THEME.muted }}>
              Total Bookings
            </div>
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            {bookingPieData.map((item, index) => (
              <div
                key={item.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: "50%",
                      background: chartColors[index],
                    }}
                  />
                  <span style={{ fontSize: 11, color: THEME.text }}>
                    {item.name}
                  </span>
                </div>

                <strong style={{ fontSize: 12, color: THEME.navy }}>
                  {formatNumber(item.value)}
                </strong>
              </div>
            ))}
          </div>
        </Panel>

        {/* PLATFORM SUMMARY */}

        <Panel
          title="Platform Summary"
          subtitle="Current platform resources"
        >
          {[
            {
              label: "Requesters",
              value: totalUsers,
              icon: <Users size={17} />,
              color: "#2587DC",
              bg: "#EAF3FF",
            },
            {
              label: "Caregivers",
              value: totalProviders,
              icon: <BriefcaseBusiness size={17} />,
              color: "#13A995",
              bg: "#E6F8F4",
            },
            {
              label: "Active Services",
              value: totalServices,
              icon: <Layers3 size={17} />,
              color: "#8B63D9",
              bg: "#F2EDFF",
            },
            {
              label: "Categories",
              value: totalCategories,
              icon: <ClipboardList size={17} />,
              color: "#D38A2F",
              bg: "#FFF5E7",
            },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "13px 0",
                borderBottom: `1px solid ${THEME.border}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 35,
                    height: 35,
                    borderRadius: 10,
                    background: item.bg,
                    color: item.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {item.icon}
                </div>

                <span
                  style={{
                    fontSize: 12,
                    color: THEME.text,
                    fontWeight: 600,
                  }}
                >
                  {item.label}
                </span>
              </div>

              <strong style={{ color: THEME.navy, fontSize: 16 }}>
                {formatNumber(item.value)}
              </strong>
            </div>
          ))}
        </Panel>
      </div>

    

   

    </div>
  );
};

// ==========================================
// COMMON STYLES
// ==========================================

const linkButtonStyle: React.CSSProperties = {
  border: "none",
  background: "transparent",
  color: "#05233d",
  fontSize: 14,
  fontWeight: 750,
  display: "flex",
  alignItems: "center",
  gap: 5,
  cursor: "pointer",
};

const EmptyState = ({ message }: { message: string }) => (
  <div
    style={{
      height: 260,
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      color: THEME.muted,
      fontSize: 12,
    }}
  >
    {message}
  </div>
);

export default Dashboard;
