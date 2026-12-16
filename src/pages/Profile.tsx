import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { MapPin, UserX } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ContentGrid } from '@/components/cards/ContentGrid';
import { SectionHeading } from '@/components/common/SectionHeading';
import { EmptyState } from '@/components/common/EmptyState';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { db } from '@/services/firebase';
import { formatDate, initials } from '@/lib/content';
import { isExam } from '@/lib/exams';
import type { User } from '@/types';

import { t } from '@/i18n';
/** Libellés des rôles ; les comptes créés avant correction portent encore les valeurs françaises. */
const ROLE_LABELS: Record<string, string> = {
  teacher: 'Enseignant',
  student: 'Étudiant',
  pupil: 'Élève',
  enseignant: 'Enseignant',
  etudiant: 'Étudiant',
  eleve: 'Élève',
};

const Profile = () => {
  const { id } = useParams();
  const { courses, books, fetchPublicCourses } = useCourseStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
  }, [fetchPublicCourses, fetchPublicExercises]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    getDoc(doc(db, 'users', id))
      .then((snapshot) => {
        if (cancelled) return;
        setProfile(snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as User) : null);
      })
      .catch((error) => console.error('Chargement du profil impossible', error))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [id]);

  const userCourses = useMemo(() => courses.filter((course) => course.teacherId === id), [courses, id]);
  const userBooks = useMemo(() => books.filter((book) => book.teacherId === id), [books, id]);
  const userAll = useMemo(() => exercises.filter((exercise) => exercise.teacherId === id), [exercises, id]);
  const userExercises = useMemo(() => userAll.filter((exercise) => !isExam(exercise)), [userAll]);
  const userExams = useMemo(() => userAll.filter(isExam), [userAll]);

  // Cours et ouvrages comptent ensemble, dans `courseStatistics`.
  const courseStats = useContentStats(
    'courseStatistics',
    useMemo(() => [...userCourses, ...userBooks].map((course) => course.id), [userCourses, userBooks]),
  );
  const exerciseStats = useContentStats(
    'exerciseStatistics',
    useMemo(() => userAll.map((exercise) => exercise.id), [userAll]),
  );

  if (loading) {
    return (
      <div className="page-container animate-pulse py-14" aria-hidden>
        <div className="flex items-center gap-5">
          <div className="h-20 w-20 rounded-full bg-muted" />
          <div className="space-y-2">
            <div className="h-7 w-56 rounded bg-muted" />
            <div className="h-4 w-32 rounded bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={UserX}
          title={t('Profil introuvable')}
          description={t('Ce membre n\'existe pas ou son profil n\'est plus accessible.')}
          action={
            <Button asChild>
              <Link to="/">{t('Retour à l\'accueil')}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const fullName = `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim();
  const location = [profile.showCity && profile.city, profile.showCountry && profile.country]
    .filter(Boolean)
    .join(', ');
  const total = userCourses.length + userBooks.length + userAll.length;

  return (
    <>
      {/* Bandeau d'identité */}
      <header className="border-b border-border bg-surface">
        <div className="page-container py-12">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar className="h-20 w-20 border border-border">
              <AvatarImage src={profile.avatar} alt="" />
              <AvatarFallback className="bg-secondary text-2xl font-bold text-secondary-foreground">
                {initials(fullName)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <span className="eyebrow">{t(ROLE_LABELS[profile.role] ?? 'Membre')}</span>
              <h1 className="mt-1.5">{fullName || t('Membre')}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="font-numeric">
                  {total} {total > 1 ? t('documents partagés') : t('document partagé')}
                </span>
                {location && (
                  <>
                    <span aria-hidden>·</span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" aria-hidden />
                      {location}
                    </span>
                  </>
                )}
                {profile.createdAt && (
                  <>
                    <span aria-hidden>·</span>
                    <span>{t('Inscrit {{createdAt}}', { createdAt: formatDate(profile.createdAt) })}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {profile.showInterests && profile.interests && profile.interests.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {profile.interests.map((interest) => (
                <li
                  key={interest}
                  className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium capitalize"
                >
                  {interest}
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <div className="page-container space-y-16 py-14">
        {total === 0 ? (
          <EmptyState
            icon={UserX}
            title={t('Aucun document public')}
            description={t('{{value}} n\'a pas encore partagé de document accessible publiquement.', { value: profile.firstName ?? t('Ce membre') })}
          />
        ) : (
          <>
            {userCourses.length > 0 && (
              <section>
                <SectionHeading title={t('Cours')} description={t('{{length}} publiés', { length: userCourses.length })} />
                <ContentGrid kind="course" items={userCourses} stats={courseStats} />
              </section>
            )}

            {userExams.length > 0 && (
              <section>
                <SectionHeading title={t('Sujets')} description={t('{{length}} publiés', { length: userExams.length })} />
                <ContentGrid kind="exercise" items={userExams} stats={exerciseStats} />
              </section>
            )}

            {userExercises.length > 0 && (
              <section>
                <SectionHeading title={t('Exercices')} description={t('{{length}} publiés', { length: userExercises.length })} />
                <ContentGrid kind="exercise" items={userExercises} stats={exerciseStats} />
              </section>
            )}

            {userBooks.length > 0 && (
              <section>
                <SectionHeading title={t('Ouvrages')} description={t('{{length}} partagés', { length: userBooks.length })} />
                <ContentGrid kind="course" items={userBooks} stats={courseStats} />
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
};

export default Profile;
