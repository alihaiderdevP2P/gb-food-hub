class UserProfile {
  const UserProfile({
    required this.id,
    required this.fullName,
    required this.email,
    this.phone,
    this.role = 'customer',
  });

  final String id;
  final String fullName;
  final String email;
  final String? phone;
  final String role;

  bool get isAdmin => role == 'admin' || role == 'super_admin';
}

abstract interface class AuthRepository {
  Future<void> signIn({required String email, required String password});
  Future<void> signUp({required String email, required String password, required String fullName, required String phone});
  Future<void> signInWithGoogle({required String redirectTo});
  Future<void> sendPasswordReset(String email);
  Future<void> signOut();
  Future<UserProfile?> fetchCurrentProfile();
  Future<void> updateProfile({required String fullName, required String phone});
  bool get isSignedIn;
}

