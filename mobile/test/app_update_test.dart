import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/app/config/app_config.dart';
import 'package:synerzam/features/updates/domain/entities/app_release.dart';
import 'package:synerzam/features/updates/domain/repositories/release_repository.dart';
import 'package:synerzam/features/updates/domain/usecases/check_for_update.dart';

class _Releases implements ReleaseRepository {
  _Releases(this._latest, {this.fails = false});

  final AppRelease? _latest;
  final bool fails;

  @override
  Future<AppRelease?> latest() async {
    if (fails) throw Exception('hors ligne');
    return _latest;
  }
}

const _release = AppRelease(version: '1.0.2', build: 3, url: 'https://synerzam.vercel.app/application');

void main() {
  test('une version plus récente est proposée', () async {
    expect(await CheckForUpdate(_Releases(_release), installedBuild: 2)(), _release);
  });

  test('la même version, ou une plus ancienne, ne déclenche rien', () async {
    expect(await CheckForUpdate(_Releases(_release), installedBuild: 3)(), isNull);
    expect(await CheckForUpdate(_Releases(_release), installedBuild: 4)(), isNull);
  });

  test('sans réseau, pas d’avis et pas d’erreur', () async {
    expect(await CheckForUpdate(_Releases(null, fails: true), installedBuild: 2)(), isNull);
  });

  test('AppConfig suit la version de pubspec.yaml', () {
    final pubspec = File('pubspec.yaml').readAsStringSync();
    final match = RegExp(r'^version:\s*([^+\s]+)\+(\d+)', multiLine: true).firstMatch(pubspec)!;
    expect(AppConfig.appVersion, match.group(1));
    expect(AppConfig.buildNumber, int.parse(match.group(2)!));
  });
}
