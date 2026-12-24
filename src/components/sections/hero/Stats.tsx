import List from '@/components/ui/List';
import { getIcon } from '@/lib/icons';
import { getContent } from '@/lib/content';
import { FC } from 'react';

interface StatsProps {}

const Stats: FC<StatsProps> = async () => {
    const { stats } = await getContent();
    return (
        <div className="hidden md:flex flex-col w-max px-4 gap-5 text-info">
            {stats.map((stat) => {
                const Icon = getIcon(stat.icon);
                return (
                    <List key={stat.strong + stat.text} sizes="xs" className="gap-4">
                        <Icon size={16} />
                        <span>
                            <b className="text-secondary">{stat.strong}</b>{' '}
                            {stat.text}
                        </span>
                    </List>
                );
            })}
        </div>
    );
};

export default Stats;
