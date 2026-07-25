import 'dart:async';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/foundation.dart';

class ConnectivityService {
  ConnectivityService({Connectivity? connectivity}) : _connectivity = connectivity ?? Connectivity();

  final Connectivity _connectivity;

  Stream<bool> get onStatusChanged async* {
    yield await checkOnline();
    yield* _connectivity.onConnectivityChanged.map(_isOnlineResult);
  }

  Future<bool> checkOnline() async {
    final results = await _connectivity.checkConnectivity();
    return _isOnlineResult(results);
  }

  bool _isOnlineResult(List<ConnectivityResult> results) {
    if (results.isEmpty) return false;
    if (kIsWeb) return true;
    return results.any((result) => result != ConnectivityResult.none);
  }
}
