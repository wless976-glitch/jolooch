import type { Metadata } from 'next';
import { DriveGame } from './_features/DriveGame';

export const metadata: Metadata = {
  title: 'Эгнээ солих тест',
  description: 'Анхны хүний харагдацтай эгнээ солих дадлагын тест.',
};

export default function DrivePage() {
  return <DriveGame />;
}
