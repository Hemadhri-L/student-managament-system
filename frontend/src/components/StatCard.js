import { motion } from 'framer-motion';

export default function StatCard({ title, value, icon: Icon, color = 'primary', delay = 0 }) {
  const colorMap = {
    primary: 'from-primary-500 to-primary-700',
    green: 'from-emerald-500 to-emerald-700',
    yellow: 'from-amber-500 to-amber-700',
    red: 'from-rose-500 to-rose-700',
    blue: 'from-sky-500 to-sky-700',
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="glass p-6 hover:border-primary-500/50 transition-all"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-slate-400 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-white mt-2">{value}</p>
        </div>
        {Icon && (
          <div className={`p-3 rounded-xl bg-gradient-to-br ${colorMap[color]} shadow-glow`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        )}
      </div>
    </motion.div>
  );
}