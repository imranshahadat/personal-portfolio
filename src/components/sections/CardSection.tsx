import { FC } from 'react';
import Card from '../ui/Card';
import { SkillItem } from '@/lib/content';

interface CardSectionProps {
    title: string;
    version?: string;
    data: SkillItem[];
}

const CardSection: FC<CardSectionProps> = ({ title, version, data }) => {
    return (
        <section className="grid gap-5 p-5 md:p-0">
            <div className="text-xl font-bold text-highlight">{title}</div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 xl::grid-cols-5 gap-5">
                {data.map((card, i) => (
                    <Card
                        href={card.href}
                        key={i}
                        title={card.title}
                        src={card.src}
                        exp={card.exp}
                    />
                ))}
            </div>
        </section>
    );
};

export default CardSection;
