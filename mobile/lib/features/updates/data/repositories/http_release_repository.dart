import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:synerzam/features/updates/domain/entities/app_release.dart';
import 'package:synerzam/features/updates/domain/repositories/release_repository.dart';

/// Lit la fiche `version.json` publiée à côté des APK.
class HttpReleaseRepository implements ReleaseRepository {
  HttpReleaseRepository(this._dio, this._manifestUrl);

  final Dio _dio;
  final String _manifestUrl;

  @override
  Future<AppRelease?> latest() async {
    final response = await _dio.get<dynamic>(
      _manifestUrl,
      options: Options(receiveTimeout: const Duration(seconds: 15), headers: {'Cache-Control': 'no-cache'}),
    );
    final raw = response.data;
    final data = raw is String ? jsonDecode(raw) : raw;
    if (data is! Map) return null;
    final version = data['version'];
    final build = data['build'];
    final url = data['url'];
    if (version is! String || build is! num || url is! String) return null;
    return AppRelease(version: version, build: build.toInt(), url: url, notes: (data['notes'] as String?) ?? '');
  }
}
