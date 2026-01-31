import { motion } from 'framer-motion';
import { Card } from './ui/card';
import { LucideIcon } from 'lucide-react';

interface FeatureHighlightProps {
    icon: LucideIcon;
    title: string;
    description: string;
    delay?: number;
}

export const FeatureHighlight = ({ icon: Icon, title, description, delay = 0 }: FeatureHighlightProps) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay }}
            whileHover={{ y: -5 }}
        >
            <Card className="p-6 h-full bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10 transition-colors group">
                <div className="flex flex-col items-center text-center space-y-4">
                    <div className="p-4 rounded-2xl bg-[#0B0E14] border border-white/5 shadow-xl group-hover:scale-110 transition-transform duration-300">
                        <Icon className="w-8 h-8 text-primary group-hover:text-white transition-colors" />
                    </div>
                    <h3 className="text-xl font-bold">{title}</h3>
                    <p className="text-muted-foreground leading-relaxed">
                        {description}
                    </p>
                </div>
            </Card>
        </motion.div>
    );
};
