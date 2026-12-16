import 'dart:async';

import 'package:synerzam/core/data/error_mapping.dart';
import 'package:synerzam/features/auth/data/datasources/auth_remote_data_source.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/domain/repositories/auth_repository.dart';

class AuthRepositoryImpl implements AuthRepository, UserRepository {
  AuthRepositoryImpl(this._remote);

  final AuthRemoteDataSource _remote;

  @override
  Stream<AuthSession> watchSession() => _remote.sessionChanges().transform(
        StreamTransformer.fromHandlers(handleError: (error, stack, sink) => sink.addError(mapError(error), stack)),
      );

  @override
  Future<void> signInWithEmail({required String email, required String password}) =>
      guard(() => _remote.signInWithEmail(email, password));

  @override
  Future<AuthSession> signInWithGoogle() => guard(_remote.signInWithGoogle);

  @override
  Future<void> register(RegistrationData data) => guard(() => _remote.register(data));

  @override
  Future<void> completeProfile(ProfileData data) => guard(() => _remote.completeProfile(data));

  @override
  Future<void> sendPasswordReset(String email) => guard(() => _remote.sendPasswordReset(email));

  @override
  Future<void> sendEmailVerification() => guard(_remote.sendEmailVerification);

  @override
  Future<void> refreshEmailVerification() => guard(_remote.refreshEmailVerification);

  @override
  Future<void> signOut() => guard(_remote.signOut);

  @override
  Future<AppUser?> getUser(String id) => guard(() => _remote.fetchUser(id));
}
