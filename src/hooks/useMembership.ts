import { useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { watchMembership } from '@/services/membershipService';
import { activePlan, type Membership, type Plan } from '@/lib/plans';

/** L'offre de l'utilisateur connecté, suivie en direct. */
export const useMembership = () => {
  const { user } = useAuthStore();
  const [membership, setMembership] = useState<Membership | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user?.id) {
      setMembership(null);
      setLoaded(true);
      return;
    }
    setLoaded(false);
    return watchMembership(user.id, (next) => {
      setMembership(next);
      setLoaded(true);
    });
  }, [user?.id]);

  return { membership, plan: activePlan(membership), loaded };
};

export interface PersonalQuota {
  plan: Plan;
  membership: Membership | null;
  loaded: boolean;
  /** Documents déjà rangés dans la bibliothèque personnelle. */
  used: number;
  limit: number | null;
  canAdd: boolean;
}

/**
 * Place restante dans la bibliothèque personnelle.
 *
 * Le décompte se fait sur les documents de l'auteur déjà chargés : les pages
 * qui s'en servent doivent les avoir demandés (fetchTeacherCourses,
 * fetchTeacherExercises), comme le fait le Studio.
 */
export const usePersonalQuota = (): PersonalQuota => {
  const { membership, plan, loaded } = useMembership();
  const { teacherCourses, teacherBooks } = useCourseStore();
  const { teacherExercises } = useExerciseStore();

  const used = useMemo(
    () =>
      [...teacherCourses, ...teacherBooks, ...teacherExercises].filter((doc) => doc.visibility === 'personal').length,
    [teacherCourses, teacherBooks, teacherExercises],
  );

  return {
    plan,
    membership,
    loaded,
    used,
    limit: plan.limit,
    canAdd: plan.limit === null || used < plan.limit,
  };
};
