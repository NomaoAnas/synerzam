import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dio/dio.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:synerzam/features/membership/domain/entities/plan.dart';
import 'package:synerzam/features/membership/domain/repositories/membership_repository.dart';

/// L'offre est lue dans Firestore ; le paiement passe par le serveur du site,
/// seul à connaître la clé du prestataire.
class FirestoreMembershipRepository implements MembershipRepository {
  FirestoreMembershipRepository(this._db, this._auth, this._dio, this._checkoutUrl);

  final FirebaseFirestore _db;
  final FirebaseAuth _auth;
  final Dio _dio;
  final String _checkoutUrl;

  @override
  Stream<Membership> watch(String userId) =>
      _db.collection('memberships').doc(userId).snapshots().map((snapshot) {
        final data = snapshot.data();
        if (data == null) return Membership.none;
        final end = data['periodEnd'];
        return Membership(
          plan: Plan.fromId(data['plan'] as String?),
          periodEnd: end is Timestamp ? end.toDate() : null,
        );
      });

  @override
  Future<Uri> startCheckout(Plan plan) async {
    final token = await _auth.currentUser?.getIdToken();
    if (token == null) throw const MembershipFailure('Connectez-vous pour choisir une offre');

    try {
      final response = await _dio.post<Map<String, dynamic>>(
        _checkoutUrl,
        data: {'plan': plan.name},
        options: Options(headers: {'Authorization': 'Bearer $token'}),
      );
      final url = response.data?['url'];
      if (url is! String) throw const MembershipFailure('Le paiement n’a pas pu démarrer');
      return Uri.parse(url);
    } on DioException catch (error) {
      final body = error.response?.data;
      final message = body is Map ? body['error'] : null;
      throw MembershipFailure(
        message is String ? message : 'Le paiement n’a pas pu démarrer, vérifiez votre connexion',
      );
    }
  }
}
