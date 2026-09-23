/// Offres de la bibliothèque personnelle.
///
/// Publier un document ou le partager avec un code restent gratuits : seuls
/// les documents gardés pour soi dépendent de l'offre. Mêmes valeurs que le
/// site (src/lib/plans.ts) et le serveur (api/_lib/plans.ts), qui fait foi.
enum Plan {
  gratuit('Gratuit', 0, 10, 'Pour garder l’essentiel'),
  essentiel('Essentiel', 500, 50, 'Pour une année de cours'),
  confort('Confort', 1000, 200, 'Pour tout un cursus'),
  illimite('Illimité', 2000, null, 'Sans jamais compter');

  const Plan(this.label, this.price, this.limit, this.tagline);

  /// En francs CFA, par mois.
  final int price;

  /// Documents personnels ; `null` pour illimité.
  final int? limit;

  final String label;
  final String tagline;

  bool get isPaid => price > 0;

  static Plan fromId(String? id) => Plan.values.firstWhere((plan) => plan.name == id, orElse: () => Plan.gratuit);
}

/// L'offre d'un utilisateur et la fin du mois payé.
class Membership {
  const Membership({required this.plan, this.periodEnd});

  final Plan plan;
  final DateTime? periodEnd;

  static const none = Membership(plan: Plan.gratuit);

  /// L'offre payée tant que son mois court, la gratuite ensuite.
  Plan activePlan(DateTime now) => periodEnd != null && periodEnd!.isAfter(now) ? plan : Plan.gratuit;

  bool isActive(DateTime now) => activePlan(now).isPaid;
}

/// Place dans la bibliothèque personnelle.
class PersonalQuota {
  const PersonalQuota({required this.plan, required this.used});

  final Plan plan;

  /// Documents déjà rangés dans la bibliothèque personnelle.
  final int used;

  int? get limit => plan.limit;

  bool get canAdd => limit == null || used < limit!;

  bool get isFull => !canAdd;

  /// Part remplie, entre 0 et 1 ; 0 quand l'offre est sans limite.
  double get share => limit == null ? 0 : (used / limit!).clamp(0, 1).toDouble();
}
