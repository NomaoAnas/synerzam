import { useState, useEffect } from 'react';

interface BirthDateSelectProps {
  value: string; // Format YYYY-MM-DD
  onChange: (date: string) => void;
}

export const BirthDateSelect = ({ value, onChange }: BirthDateSelectProps) => {
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  const months = [
    { value: '01', label: 'Janvier' },
    { value: '02', label: 'Février' },
    { value: '03', label: 'Mars' },
    { value: '04', label: 'Avril' },
    { value: '05', label: 'Mai' },
    { value: '06', label: 'Juin' },
    { value: '07', label: 'Juillet' },
    { value: '08', label: 'Août' },
    { value: '09', label: 'Septembre' },
    { value: '10', label: 'Octobre' },
    { value: '11', label: 'Novembre' },
    { value: '12', label: 'Décembre' },
  ];

  // Générer les années (18 à 100 ans)
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 83 }, (_, i) => currentYear - 18 - i);

  // Calculer si une année est bissextile
  const isLeapYear = (year: number) => {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  };

  // Obtenir le nombre de jours dans un mois
  const getDaysInMonth = (month: string, year: string) => {
    if (!month || !year) return 31;
    
    const monthNum = parseInt(month);
    const yearNum = parseInt(year);

    if ([1, 3, 5, 7, 8, 10, 12].includes(monthNum)) return 31;
    if ([4, 6, 9, 11].includes(monthNum)) return 30;
    if (monthNum === 2) return isLeapYear(yearNum) ? 29 : 28;
    
    return 31;
  };

  const maxDays = getDaysInMonth(month, year);

  // Parser la valeur initiale
  useEffect(() => {
    if (value && value.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [y, m, d] = value.split('-');
      setYear(y);
      setMonth(m);
      setDay(d);
    }
  }, []);

  // Mettre à jour la date complète
  useEffect(() => {
    if (day && month && year) {
      const formattedDay = day.padStart(2, '0');
      const formattedMonth = month.padStart(2, '0');
      onChange(`${year}-${formattedMonth}-${formattedDay}`);
    }
  }, [day, month, year]);

  // Ajuster le jour si nécessaire quand le mois ou l'année change
  useEffect(() => {
    if (day && parseInt(day) > maxDays) {
      setDay(maxDays.toString());
    }
  }, [month, year, maxDays]);

  const selectClassName = "w-full border-2 border-purple-200 rounded-lg px-4 py-3 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all appearance-none cursor-pointer bg-white text-gray-700 font-medium";

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-purple-600">
        Date de naissance
      </label>
      <div className="grid grid-cols-3 gap-3">
        {/* Jour */}
        <div className="relative">
          <select
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className={selectClassName}
            required
          >
            <option value="">Jour</option>
            {Array.from({ length: maxDays }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-purple-600">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* Mois */}
        <div className="relative">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className={selectClassName}
            required
          >
            <option value="">Mois</option>
            {months.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-purple-600">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* Année */}
        <div className="relative">
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className={selectClassName}
            required
          >
            <option value="">Année</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-purple-600">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
