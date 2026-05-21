import { motion } from 'framer-motion';

export default function ChartCard({ title, icon: Icon, action, children, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={`glass p-5 sm:p-6 ${className}`}
    >
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
          {Icon && <Icon className="w-5 h-5 text-primary-400" />}
          {title}
        </h3>
        {action}
      </div>
      <div className="w-full">{children}</div>
    </motion.div>
  );
}