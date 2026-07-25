import 'package:gb_foodhub/features/auth/domain/auth_repository.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class SupabaseAuthRepository implements AuthRepository {
  const SupabaseAuthRepository(this._client);

  final SupabaseClient _client;

  @override
  bool get isSignedIn => _client.auth.currentUser != null;

  @override
  Future<void> signIn({required String email, required String password}) async {
    await _client.auth.signInWithPassword(email: email, password: password);
  }

  @override
  Future<void> signUp({
    required String email,
    required String password,
    required String fullName,
    required String phone,
  }) async {
    final result = await _client.auth.signUp(
      email: email,
      password: password,
      data: {'full_name': fullName, 'phone': phone},
    );
    // Profile is created by public.handle_new_user(); upsert is a best-effort sync.
    final user = result.user;
    if (user == null || result.session == null) return;
    try {
      await _client.from('profiles').upsert({
        'id': user.id,
        'email': email,
        'full_name': fullName,
        'phone': phone,
        'role': 'customer',
      });
    } catch (_) {
      // Trigger already created the row, or email confirmation delayed the session.
    }
  }

  @override
  Future<void> signInWithGoogle({required String redirectTo}) async {
    await _client.auth.signInWithOAuth(
      OAuthProvider.google,
      redirectTo: redirectTo,
    );
  }

  @override
  Future<void> sendPasswordReset(String email) => _client.auth.resetPasswordForEmail(email);

  @override
  Future<void> signOut() => _client.auth.signOut();

  @override
  Future<UserProfile?> fetchCurrentProfile() async {
    final user = _client.auth.currentUser;
    if (user == null) return null;
    final row = await _client.from('profiles').select().eq('id', user.id).maybeSingle();
    if (row == null) return null;
    return UserProfile(
      id: row['id'] as String,
      fullName: row['full_name'] as String,
      email: row['email'] as String,
      phone: row['phone'] as String?,
      role: row['role'] as String? ?? 'customer',
    );
  }

  @override
  Future<void> updateProfile({required String fullName, required String phone}) async {
    final user = _client.auth.currentUser;
    if (user == null) throw StateError('Authentication required.');
    await _client.from('profiles').update({'full_name': fullName, 'phone': phone}).eq('id', user.id);
  }
}
