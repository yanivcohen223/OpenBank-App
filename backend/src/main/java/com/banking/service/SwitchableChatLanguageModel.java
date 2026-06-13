package com.banking.service;

import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.model.output.Response;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

/**
 * A ChatLanguageModel facade that delegates to either the OpenAI or Gemini
 * model and lets the active provider be switched at runtime (volatile flag,
 * toggled via the /api/ai/provider endpoint).
 */
public class SwitchableChatLanguageModel implements ChatLanguageModel {

    private static final Logger log = LoggerFactory.getLogger(SwitchableChatLanguageModel.class);

    private final ChatLanguageModel openAiModel;
    private final ChatLanguageModel geminiModel;
    private volatile String currentProvider = "gemini"; // Default

    public SwitchableChatLanguageModel(ChatLanguageModel openAiModel, ChatLanguageModel geminiModel,
            String initialProvider) {
        this.openAiModel = openAiModel;
        this.geminiModel = geminiModel;
        this.currentProvider = initialProvider != null ? initialProvider : "gemini";
    }

    public void setProvider(String provider) {
        if ("openai".equalsIgnoreCase(provider) || "gemini".equalsIgnoreCase(provider)) {
            this.currentProvider = provider.toLowerCase();
            log.info("Switched AI Provider to: {}", this.currentProvider);
        } else {
            throw new IllegalArgumentException("Unknown provider: " + provider);
        }
    }

    public String getCurrentProvider() {
        return currentProvider;
    }

    @Override
    public Response<AiMessage> generate(List<ChatMessage> messages) {
        return getActiveModel().generate(messages);
    }

    @Override
    public Response<AiMessage> generate(List<ChatMessage> messages,
            List<dev.langchain4j.agent.tool.ToolSpecification> toolSpecifications) {
        return getActiveModel().generate(messages, toolSpecifications);
    }

    @Override
    public Response<AiMessage> generate(List<ChatMessage> messages,
            dev.langchain4j.agent.tool.ToolSpecification toolSpecification) {
        return getActiveModel().generate(messages, toolSpecification);
    }

    private ChatLanguageModel getActiveModel() {
        if ("openai".equals(currentProvider)) {
            return openAiModel;
        }
        return geminiModel;
    }
}
