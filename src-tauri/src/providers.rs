pub const PROVIDER_OPENAI: &str = "openai";
pub const PROVIDER_ANTHROPIC: &str = "anthropic";
pub const PROVIDER_GEMINI: &str = "gemini";
pub const PROVIDER_OPENAI_COMPATIBLE: &str = "openai-compatible";
pub const PROVIDER_ANTHROPIC_COMPATIBLE: &str = "anthropic-compatible";

pub fn is_supported_provider(provider_id: &str) -> bool {
    matches!(
        provider_id,
        PROVIDER_OPENAI
            | PROVIDER_ANTHROPIC
            | PROVIDER_GEMINI
            | PROVIDER_OPENAI_COMPATIBLE
            | PROVIDER_ANTHROPIC_COMPATIBLE
    )
}

